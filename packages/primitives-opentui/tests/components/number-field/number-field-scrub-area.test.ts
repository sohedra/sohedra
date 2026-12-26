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
});
