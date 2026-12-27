// Slider.Thumb in the terminal: its cell, its keys, Tab from one to the next, and its form.
import { describe, expect, it, vi } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(SliderDemo, props);
	const lines = async () => (await frame()).split("\n");
	const focused = () => setup.renderer.currentFocusedRenderable?.id;
	return { setup, keys: setup.mockInput, lines, focused, value: async () => (await lines())[1] };
}

describe("Slider.Thumb", () => {
	it.each([
		[0, "0"],
		[4, "0"],
		[50, "     0"],
		[96, "          0"],
		[100, "          0"],
	])("draws %i in its cell", async (defaultValue, row) => {
		const { lines } = await draw({ defaultValue });
		expect((await lines())[2]).toBe(row);
	});

	it("stays inside its control when it is wider than a cell", async () => {
		const { lines } = await draw({ defaultValue: 100, thumb: { width: 3 } });
		expect((await lines())[2]).toBe("        0");
	});

	it("steps with its keys, and commits each step", async () => {
		const onValueCommitted = vi.fn();
		const { keys, value } = await draw({ defaultValue: 50, onValueCommitted });
		keys.pressTab();
		keys.pressArrow("right");
		expect(await value()).toBe("51");
		keys.pressArrow("down", { shift: true });
		expect(await value()).toBe("41");
		keys.pressKey("END");
		expect(await value()).toBe("100");
		keys.pressKey("HOME");
		expect(await value()).toBe("0");
		expect(onValueCommitted).toHaveBeenCalledTimes(4);
	});

	it("is a stop for Tab, and keeps the arrows between its neighbors", async () => {
		const { keys, value, focused } = await draw({ defaultValue: [20, 21] });
		keys.pressTab();
		await value();
		expect(focused()).toBe("thumb-0");
		keys.pressArrow("right");
		keys.pressArrow("right");
		expect(await value()).toBe("21 – 21");
		keys.pressTab();
		await value();
		expect(focused()).toBe("thumb-1");
	});

	it("takes focus from a press on the slider, and from its label", async () => {
		const { setup, focused } = await draw({ defaultValue: 50 });
		await setup.mockMouse.click(1, 0);
		expect(focused()).toBe("thumb-0");
		setup.renderer.currentFocusedRenderable?.blur();
		await setup.mockMouse.click(8, 2);
		expect(focused()).toBe("thumb-0");
	});

	it("is sent with its form, and reset with it", async () => {
		const { setup, keys, lines, value } = await draw({ defaultValue: 50 });
		keys.pressTab();
		keys.pressArrow("right");
		keys.pressTab();
		keys.pressEnter();
		expect((await lines()).at(-1)).toBe('{"volume":51}');
		setup.renderer.root.findDescendantById("reset")!.focus();
		keys.pressEnter();
		expect(await value()).toBe("50");
	});
});
