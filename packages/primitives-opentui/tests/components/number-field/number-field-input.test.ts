// NumberField.Input in the terminal: typing, the arrows with Shift and Alt, a paste and the wheel; keys
// that make no number do nothing.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(NumberFieldDemo, props);
	setup.renderer.root.findDescendantById("input")!.focus();
	return {
		setup,
		keys: setup.mockInput,
		frame,
		/** The value. */
		value: async () => (await frame()).split("\n").at(-2),
		/** The row with the text field. */
		row: async () => (await frame()).split("\n")[1],
	};
}

describe("NumberField.Input", () => {
	it("takes a number as it is typed, and formats it once it is left", async () => {
		const { keys, value, row } = await draw();
		await keys.typeText("12x34.5");
		expect(await value()).toBe("1234.5");
		expect(await row()).toMatch(/^- 1234\.5 +\+$/);
		keys.pressTab();
		expect(await row()).toMatch(/^- 1,234\.5 +\+$/);
	});

	it("steps with the arrows, further with Shift and less with Alt, and to its bounds", async () => {
		const { keys, value } = await draw({ defaultValue: 5, min: 0, max: 20 });
		keys.pressArrow("up");
		expect(await value()).toBe("6");
		keys.pressArrow("up", { shift: true });
		expect(await value()).toBe("16");
		keys.pressArrow("down", { meta: true });
		expect(await value()).toBe("15.9");
		keys.pressKey("END");
		expect(await value()).toBe("20");
	});

	it("takes a number that is pasted at the caret, and no other text", async () => {
		const { keys, value } = await draw({ defaultValue: 5 });
		await keys.pasteBracketedText("25");
		expect(await value()).toBe("525");
		const empty = await draw();
		await empty.keys.pasteBracketedText("abc");
		expect(await empty.value()).toBe("none");
	});

	it("steps with the wheel, if it may", async () => {
		const { setup, value } = await draw({ defaultValue: 5, allowWheelScrub: true });
		const { x, y } = setup.renderer.root.findDescendantById("input")!;
		await setup.mockMouse.scroll(x, y, "up");
		expect(await value()).toBe("6");
		const still = await draw({ defaultValue: 5 });
		await still.setup.mockMouse.scroll(x, y, "up");
		expect(await still.value()).toBe("5");
	});

	it("blocks its form while it is out of its range", async () => {
		const { keys, frame } = await draw({ max: 10, allowOutOfRange: true });
		await keys.typeText("11");
		keys.pressEnter();
		expect(await frame()).toContain("Too much");
	});

	it("steps with the wheel over it alone, and not for a turn sideways", async () => {
		const { setup, value } = await draw({ defaultValue: 5, allowWheelScrub: true });
		const { x, y } = setup.renderer.root.findDescendantById("input")!;
		await setup.mockMouse.scroll(x, y, "left");
		await setup.mockMouse.scroll(x, y, "right");
		await setup.mockMouse.scroll(x, y + 20, "up");
		expect(await value()).toBe("5");
	});

	it("takes no text while it is read-only", async () => {
		const { keys, value, row } = await draw({ defaultValue: 5, readOnly: true });
		await keys.typeText("7");
		await keys.pasteBracketedText("25");
		keys.pressBackspace();
		expect(await value()).toBe("5");
		expect(await row()).toMatch(/^- 5 +\+$/);
	});
});
