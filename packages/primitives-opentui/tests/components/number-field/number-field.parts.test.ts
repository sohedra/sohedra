import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import NumberFieldStates from "./fixtures/number-field-states.svelte";

const PARTS = ["Root", "ScrubArea", "Group", "Decrement", "Input", "Increment"];

/** The number field, with the state each part was given last in `told`. */
async function draw(root: ComponentProps<typeof NumberFieldStates>["root"] = {}) {
	const states: Record<string, object> = {};
	const field = await drawEntry(NumberFieldStates, { told: states, root });
	return { ...field, states };
}

describe("NumberField's parts", () => {
	it("are told the value, the text and what the field is", async () => {
		const { states, props, act, focus, press } = await draw({
			defaultValue: 1234,
			required: true,
		});
		for (const part of PARTS) {
			expect(states[part]).toMatchObject({
				value: 1234,
				inputValue: "1,234",
				required: true,
				readOnly: false,
				disabled: false,
				scrubbing: false,
			});
		}
		await focus("input");
		await press("Back");
		props.root = { readOnly: true };
		await act();
		for (const part of PARTS) {
			expect(states[part]).toMatchObject({ value: 123, inputValue: "1,23", readOnly: true });
		}
	});

	it("say that the field is scrubbed, and that only one stepper is at its bound", async () => {
		const { states, hold, moveTo, letGo } = await draw({ defaultValue: 5, max: 7 });
		await hold("area");
		await moveTo("area", { dx: 4 });
		for (const part of PARTS) {
			expect(states[part]).toMatchObject({ scrubbing: true, value: 7 });
		}
		expect(states.Increment).toMatchObject({ disabled: true });
		expect(states.Decrement).toMatchObject({ disabled: false });
		expect(states.Input).toMatchObject({ disabled: false });
		await letGo("area");
		expect(states.Root).toMatchObject({ scrubbing: false });
	});

	it("work with a text field that the app renders inside its own box", async () => {
		const { focus, press, type, click, focused, textIn } = await draw({ defaultValue: 5 });
		await click("more");
		expect(focused()).toBe("input");
		await type("0");
		await press("Up");
		expect(textIn("input")).toBe("61");
		await focus("input");
		expect(focused()).toBe("input");
	});
});
