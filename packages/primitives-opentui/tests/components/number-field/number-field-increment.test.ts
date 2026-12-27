// NumberField.Increment and Decrement in the terminal: a click steps once and leaves focus to the
// input; holding steps on until the button goes up, wherever that is.
import { describe, expect, it, vi } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(NumberFieldDemo, props);
	const placeOf = (id: string) => {
		const { x, y } = setup.renderer.root.findDescendantById(id)!;
		return [x, y] as const;
	};
	return {
		setup,
		mouse: setup.mockMouse,
		placeOf,
		value: async () => Number((await frame()).split("\n").at(-2)),
	};
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("NumberField.Increment", () => {
	it("steps once with each click, down with Decrement, and focuses the input", async () => {
		const onValueCommitted = vi.fn();
		const { setup, mouse, placeOf, value } = await draw({ defaultValue: 5, onValueCommitted });
		await mouse.click(...placeOf("more"));
		await mouse.click(...placeOf("more"));
		await mouse.click(...placeOf("less"));
		expect(await value()).toBe(6);
		expect(onValueCommitted.mock.calls.map(([committed]) => committed)).toEqual([6, 7, 6]);
		expect(setup.renderer.currentFocusedRenderable?.id).toBe("input");
	});

	it("steps on while it is held, until the button goes up anywhere", async () => {
		const { mouse, placeOf, value } = await draw({ defaultValue: 0 });
		await mouse.pressDown(...placeOf("more"));
		await wait(600);
		const held = await value();
		expect(held).toBeGreaterThan(2);
		await mouse.release(...placeOf("submit"));
		await wait(150);
		expect(await value()).toBe(held);
	});

	it("steps on only while the mouse is on it, and stops with a release over nothing", async () => {
		const { mouse, placeOf, value } = await draw({ defaultValue: 0 });
		const [x, y] = placeOf("more");
		await mouse.pressDown(x, y);
		await mouse.moveTo(x, y + 15);
		await wait(600);
		expect(await value()).toBe(1);
		await mouse.moveTo(x, y);
		expect(await value()).toBe(2);
		await mouse.moveTo(x, y + 15);
		await mouse.release(x, y + 15);
		await mouse.moveTo(x, y);
		await wait(600);
		expect(await value()).toBe(2);
	});
});
