// CheckboxGroup in the terminal: Tab stops at each checkbox and Space ticks it; a parent checkbox ticks
// all, and a form is sent the ticked ones that aren't disabled.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import CheckboxGroupDemo from "./fixtures/checkbox-group-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(CheckboxGroupDemo, props);
	return {
		keys: setup.mockInput,
		focus: (id: string) => setup.renderer.root.findDescendantById(id)!.focus(),
		/** The value, and what the form was sent. */
		result: async () => (await frame()).split("\n").slice(-2),
	};
}

describe("CheckboxGroup", () => {
	it("ticks one after another by the keyboard", async () => {
		const { keys, focus, result } = await draw();
		focus("all");
		for (const key of ["tab", " ", "tab", " "]) {
			if (key === "tab") keys.pressTab();
			else keys.pressKey(key);
			await result();
		}
		expect((await result())[0]).toBe("olives");
		focus("all");
		keys.pressKey(" ");
		expect((await result())[0]).toBe("ham+olives+corn");
	});

	it("gives a form the ticked ones that aren't disabled", async () => {
		const { keys, focus, result } = await draw({ value: ["ham", "olives"], off: ["ham"] });
		focus("submit");
		keys.pressEnter();
		expect((await result())[1]).toBe('{"toppings":["olives"]}');
	});
});
