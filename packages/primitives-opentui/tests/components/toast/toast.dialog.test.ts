import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ToastOverDialog from "./fixtures/toast-over-dialog.svelte";

const draw = async () => {
	const screen = await drawScreen(ToastOverDialog, {}, { width: 60, height: 20 });
	await screen.focus("save");
	await screen.press("Enter");
	return screen;
};

describe("A toast over a modal dialog", () => {
	it("is pressed without closing the dialog, which gets its focus back", async () => {
		const { log, click, linesOf, focused } = await draw();
		await click("a title");
		expect(linesOf("a title")).toEqual(["Saved"]);
		await click("a close", 0);
		expect(linesOf("a title")).toBeNull();
		expect(linesOf("popup")).toEqual(["Save"]);
		expect(focused()).toBe("save");
		expect(log).toEqual(["close a"]);
	});

	it("closes alone on Escape while it has focus, by F6 or the mouse", async () => {
		const { log, act, setup, press, click, linesOf, focused } = await draw();
		await act(() => setup.mockInput.pressKey("F6"));
		await click("a title");
		await press("Escape");
		expect(linesOf("a title")).toBeNull();
		expect(linesOf("popup")).toEqual(["Save"]);
		expect(focused()).toBe("save");
		await press("Escape");
		expect(log).toEqual(["dialog:false:escape-key"]);
	});

	it("leaves Escape to the dialog while that has focus", async () => {
		const { log, press, linesOf } = await draw();
		await press("Escape");
		expect(linesOf("popup")).toBeNull();
		expect(linesOf("a title")).toEqual(["Saved"]);
		expect(log).toEqual(["dialog:false:escape-key"]);
	});
});
