// PasswordField.Input in the terminal: no frame holds a hidden password, only a bullet for each cell it
// takes, with the caret where the text has it.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(PasswordFieldDemo, props);
	const input = setup.renderer.root.findDescendantById("input")!;
	input.focus();
	return {
		setup,
		frame,
		keys: setup.mockInput,
		/** What is drawn of the field and its toggle. */
		field: async () => (await frame()).split("\n")[0],
	};
}

describe("PasswordField.Input", () => {
	it("shows a bullet for each character, from the first frame on", async () => {
		const { keys, field } = await draw({ input: { defaultValue: "ab" } });
		expect(await field()).toBe("••           show");
		await keys.typeText("c");
		expect(await field()).toBe("•••          show");
	});

	it("shows two for a wide character, and only those in view of a long text", async () => {
		const { keys, field } = await draw();
		await keys.typeText("日a");
		expect(await field()).toBe("•••          show");
		await keys.pasteBracketedText("a-very-long-secret");
		const long = await field();
		expect(long).toMatch(/^•+ *show$/);
		keys.pressKey("HOME");
		expect(await field()).toBe("•••••••••••• show");
	});

	it("shows its placeholder while it is empty", async () => {
		const { field } = await draw();
		expect(await field()).toBe("Password     show");
	});

	it("can't be selected with the mouse while it is hidden", async () => {
		const { setup, keys } = await draw({ input: { defaultValue: "hunter2" } });
		await setup.mockMouse.drag(0, 0, 8, 0);
		expect(setup.renderer.getSelection()?.getSelectedText() ?? "").toBe("");
		setup.renderer.root.findDescendantById("toggle")!.focus();
		keys.pressEnter();
		await setup.renderOnce();
		await setup.mockMouse.drag(0, 0, 8, 0);
		expect(setup.renderer.getSelection()?.getSelectedText()).toContain("hunter2");
	});

	it("shows the text while it is revealed, and hides it on a submit", async () => {
		const { setup, keys, frame, field } = await draw({ input: { defaultValue: "hunter2" } });
		const { x, y } = setup.renderer.root.findDescendantById("toggle")!;
		await setup.mockMouse.click(x, y);
		expect(await field()).toBe("hunter2      hide");
		// The press left focus, and so the keys, in the input.
		await keys.typeText("3");
		expect(await field()).toBe("hunter23     hide");
		keys.pressEnter();
		expect(await field()).toBe("••••••••     show");
		expect(await frame()).toContain("sent 23 characters");
	});

	it("drops what was selected as it hides, whatever its own selectable says", async () => {
		const input = { defaultValue: "hunter2", selectable: true };
		const { setup, keys } = await draw({ defaultRevealed: true, input });
		await setup.mockMouse.drag(0, 0, 8, 0);
		expect(setup.renderer.getSelection()?.getSelectedText()).toContain("hunter2");
		keys.pressEnter();
		await setup.renderOnce();
		expect(setup.renderer.getSelection()?.getSelectedText() ?? "").toBe("");
		await setup.mockMouse.drag(0, 0, 8, 0);
		expect(setup.renderer.getSelection()?.getSelectedText() ?? "").toBe("");
	});

	it.each([1, 0.5])("draws its bullets in the text's colors at opacity %d", async (opacity) => {
		const looks = {
			opacity,
			textColor: "#ffff00",
			backgroundColor: "#00ff00",
			focusedTextColor: "#0000ff",
			focusedBackgroundColor: "#ff0000",
		};
		const colorsOf = async (isRevealed: boolean) => {
			const input = { defaultValue: "ab", ...looks };
			const { setup, frame } = await draw({ defaultRevealed: isRevealed, input });
			const colors = async () => {
				await frame();
				const { fg, bg } = setup.captureSpans().lines[0]!.spans[0]!;
				return [fg.toInts(), bg.toInts()];
			};
			const focused = await colors();
			setup.renderer.root.findDescendantById("toggle")!.focus();
			return [focused, await colors()];
		};
		expect(await colorsOf(false)).toEqual(await colorsOf(true));
	});
});
