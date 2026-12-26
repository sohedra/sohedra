// ToggleGroup in the terminal: one toggle is on at a time, or several with `multiple`; the arrows move
// focus between the toggles that take it, and the row follows the text's direction.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import ToggleGroupDemo from "./fixtures/toggle-group-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const setup = await drawn(ToggleGroupDemo, props);
	const rows = async () => {
		flushSync();
		await setup.renderOnce();
		return setup
			.captureCharFrame()
			.split("\n")
			.map((line) => line.trimEnd());
	};
	await rows();
	return { setup, rows, focused: () => setup.renderer.currentFocusedRenderable?.id };
}

describe("ToggleGroup", () => {
	it("keeps one toggle on at a time, or several with multiple", async () => {
		const one = await draw();
		expect((await one.rows())[0]).toBe("left center right");
		await one.setup.mockMouse.click(13, 0);
		expect((await one.rows())[1]).toBe("right");
		const several = await draw({ multiple: true });
		await several.setup.mockMouse.click(13, 0);
		expect((await several.rows())[1]).toBe("left+right");
	});

	it("disables its toggles", async () => {
		const { setup, rows } = await draw({ disabled: true });
		await setup.mockMouse.click(13, 0);
		expect((await rows())[1]).toBe("left");
	});

	it("moves focus past a disabled toggle, and turns one on with a key", async () => {
		const { setup, rows, focused } = await draw();
		setup.renderer.root.findDescendantById("left")!.focus();
		setup.mockInput.pressArrow("right");
		expect(focused()).toBe("right");
		setup.mockInput.pressEnter();
		expect((await rows())[1]).toBe("right");
	});

	it("reverses its row and its arrows right to left", async () => {
		const { setup, rows, focused } = await draw({ direction: "rtl" });
		expect((await rows())[0]!.trim()).toBe("right center left");
		setup.renderer.root.findDescendantById("left")!.focus();
		setup.mockInput.pressArrow("left");
		expect(focused()).toBe("right");
	});
});
