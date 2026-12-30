import { MouseButtons } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxLabelled from "./fixtures/combobox-labelled.svelte";

describe("Combobox.Label", () => {
	it.each([
		{ inside: false, control: "input" },
		{ inside: true, control: "trigger" },
	])(
		"puts focus on the $control when it is pressed, and opens nothing",
		async ({ inside, control }) => {
			const { log, click, focused, linesOf } = await drawScreen(ComboboxLabelled, { inside });
			await click("label");
			expect(focused()).toBe(control);
			expect(linesOf("popup")).toBeNull();
			expect(log).toEqual([]);
		},
	);

	it("leaves a press on a button in it to that", async () => {
		const { log, click, focused } = await drawScreen(ComboboxLabelled, {});
		await click("help", 0);
		expect(focused()).toBe("help");
		expect(log).toEqual(["help"]);
	});

	it("does nothing for the right button, or for a disabled combobox", async () => {
		const { props, act, mouse, boxOf, click, focused } = await drawScreen(ComboboxLabelled, {});
		const [x, y] = boxOf("label");
		await act(() => mouse.click(x, y, MouseButtons.RIGHT));
		expect(focused()).not.toBe("input");
		props.disabled = true;
		await act();
		await click("label");
		expect(focused()).not.toBe("input");
	});
});
