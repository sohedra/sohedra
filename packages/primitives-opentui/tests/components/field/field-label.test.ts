import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldLabelled from "./fixtures/field-labelled.svelte";

const draw = (props: ComponentProps<typeof FieldLabelled> = {}) =>
	drawScreen(FieldLabelled, props, { height: 14 });

describe("Field.Label", () => {
	it("focuses its text field, with the caret at the end", async () => {
		const { click, type, focused, textIn } = await draw();
		await click("name label");
		expect(focused()).toBe("name");
		await type("!");
		expect(textIn("name")).toBe("Ada!");
	});

	it("does nothing with another button, or while its text field is disabled", async () => {
		const { props, mouse, boxOf, act, click, focused } = await draw();
		const [x, y] = boxOf("name label");
		await act(() => mouse.click(x, y, 2));
		expect(focused()).toBeNull();
		props.disabled = true;
		await act();
		await click("name label");
		expect(focused()).toBeNull();
	});

	it("focuses its text field, not the scrollbox around them", async () => {
		const { click, focused } = await draw({ scrolls: true });
		await click("name label");
		expect(focused()).toBe("name");
	});

	it("focuses and presses the switch in it, which a click on the switch itself does once", async () => {
		const { click, press, focused, log } = await draw();
		await click("switch label");
		expect(log).toEqual(["true"]);
		expect(focused()).toBe("switch");
		await press("Space");
		await click("switch");
		expect(log).toEqual(["true", "false", "true"]);
	});

	it("leaves a press on another control in it to that", async () => {
		const { click, log } = await draw();
		await click("why");
		expect(log).toEqual(["why"]);
	});

	it("leaves a press that its own handler prevents alone", async () => {
		const { click, focused } = await draw({
			label: { onMouseDown: (event) => event.preventSohedraHandler() },
		});
		await click("name label");
		expect(focused()).toBeNull();
	});

	describe("in a Field.Item", () => {
		it("presses the control of its item alone", async () => {
			const { click, log } = await draw();
			await click("daily label");
			expect(log).toEqual(["daily"]);
			await click("weekly label");
			expect(log).toEqual(["daily", "weekly"]);
		});

		it("does nothing while the item is disabled, which it says, as its description does", async () => {
			const { click, log, linesOf } = await draw({ item: { disabled: true } });
			await click("daily label");
			expect(log).toEqual([]);
			expect(linesOf("item says")).toEqual(["disabled"]);
			expect(linesOf("daily label")).toEqual(["daily disabled"]);
			expect(linesOf("daily description")).toEqual(["disabled"]);
			expect(linesOf("weekly label")).toEqual(["weekly -"]);
		});
	});
});
