// NumberField.ScrubArea in the terminal: each cell the mouse is dragged steps the value.
import { describe, expect, it, vi } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

describe("NumberField.ScrubArea", () => {
	it("steps by the cells the mouse moves, beyond the area too, and commits once", async () => {
		const onValueCommitted = vi.fn();
		const { setup, frame } = await drawnText(NumberFieldDemo, {
			defaultValue: 0,
			onValueCommitted,
		});
		await setup.mockMouse.drag(1, 0, 11, 0);
		expect((await frame()).split("\n").at(-2)).toBe("10");
		expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(10, expect.anything());
	});

	it("goes on outside a narrow area, and ends with the release there", async () => {
		const onValueCommitted = vi.fn();
		const { setup, frame } = await drawnText(NumberFieldDemo, {
			defaultValue: 0,
			onValueCommitted,
			areaWidth: 6,
		});
		const value = async () => (await frame()).split("\n").at(-2);
		await setup.mockMouse.drag(1, 0, 31, 0);
		expect(await value()).toBe("30");
		expect(onValueCommitted).toHaveBeenCalledOnce();
		await setup.mockMouse.moveTo(1, 0);
		expect(await value()).toBe("30");
	});

	it("ends without a commit when the field is read-only", async () => {
		const onValueCommitted = vi.fn();
		const { setup, frame } = await drawnText(NumberFieldDemo, {
			defaultValue: 0,
			onValueCommitted,
			stopAt: 5,
		});
		await setup.mockMouse.pressDown(1, 0);
		for (let x = 2; x <= 11; x++) {
			await setup.mockMouse.moveTo(x, 0);
			await frame();
		}
		await setup.mockMouse.release(11, 0);
		expect((await frame()).split("\n").at(-2)).toBe("5");
		expect(onValueCommitted).not.toHaveBeenCalled();
	});
});
