// Slider.Control in the terminal: the mouse presses, drags and lets go, on whole cells.
import { describe, expect, it, vi } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

/** The row the control is on: the label and the value are above it. */
const ROW = 2;

async function draw(props: Record<string, unknown> = {}) {
	const onValueChange = vi.fn();
	const onValueCommitted = vi.fn();
	const { setup, frame } = await drawnText(SliderDemo, {
		onValueChange,
		onValueCommitted,
		...props,
	});
	const lines = async () => (await frame()).split("\n");
	return {
		mouse: setup.mockMouse,
		onValueChange,
		onValueCommitted,
		value: async () => (await lines())[1],
		/** The control as it is drawn, a digit for each thumb. */
		control: async () => (await lines())[ROW],
		lines,
	};
}

describe("Slider.Control", () => {
	it("reaches both ends of eleven cells, and commits once", async () => {
		const { mouse, value, control, onValueChange, onValueCommitted } = await draw();
		await mouse.pressDown(5, ROW);
		expect(await value()).toBe("50");
		expect(onValueChange.mock.lastCall![1]).toMatchObject({ reason: "track-press" });
		expect(await control()).toBe("     0");
		await mouse.moveTo(10, ROW);
		expect(await value()).toBe("100");
		expect(await control()).toBe("          0");
		expect(onValueCommitted).not.toHaveBeenCalled();
		await mouse.release(10, ROW);
		expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(100, expect.anything());
	});

	it("stops at the ends of the control, beyond which the mouse may go", async () => {
		const { mouse, value } = await draw({ defaultValue: 50 });
		await mouse.drag(5, ROW, 40, ROW + 3);
		expect(await value()).toBe("100");
		await mouse.drag(10, ROW, 0, 0);
		expect(await value()).toBe("0");
	});

	it("takes hold of a thumb without a change", async () => {
		const { mouse, value, onValueChange } = await draw({ defaultValue: 53 });
		await mouse.click(5, ROW);
		expect(await value()).toBe("53");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("moves the closest thumb, which pushes the other along", async () => {
		const { mouse, value, control } = await draw({ defaultValue: [20, 60] });
		await mouse.click(5, ROW);
		expect(await value()).toBe("20 – 50");
		await mouse.drag(5, ROW, 1, ROW);
		expect(await value()).toBe("10 – 10");
		expect(await control()).toMatch(/^ \d$/);
	});

	it("runs from the bottom up when it is vertical", async () => {
		const { mouse, value, lines } = await draw({ orientation: "vertical" });
		expect((await lines()).slice(ROW, ROW + 11).at(-1)).toBe("0");
		await mouse.click(0, ROW + 2);
		expect(await value()).toBe("80");
		expect((await lines())[ROW + 2]).toBe("0");
	});

	it("runs from the right in right-to-left text", async () => {
		const { mouse, value, control } = await draw({ direction: "rtl" });
		expect(await control()).toBe("          0");
		await mouse.click(2, ROW);
		expect(await value()).toBe("80");
		expect(await control()).toBe("  0");
	});

	it("does nothing while it is disabled", async () => {
		const { mouse, value } = await draw({ disabled: true });
		await mouse.click(5, ROW);
		expect(await value()).toBe("0");
	});
});
