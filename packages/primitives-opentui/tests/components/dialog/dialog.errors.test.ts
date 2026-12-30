import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Dialog } from "../../../src/index.js";
import { drawDialog } from "../../kit/kit-dialog.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogMisplaced from "./fixtures/dialog-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Dialog", () => {
	it.each([
		{ name: "Portal", at: "nothing", needs: "Root" },
		{ name: "Backdrop", at: "nothing", needs: "Root" },
		{ name: "Viewport", at: "root", needs: "Portal" },
		{ name: "Popup", at: "nothing", needs: "Root" },
		{ name: "Popup", at: "root", needs: "Portal" },
		{ name: "Title", at: "nothing", needs: "Root" },
		{ name: "Description", at: "nothing", needs: "Root" },
		{ name: "Close", at: "nothing", needs: "Root" },
	] as const)("throws for a $name outside a $needs", async ({ name, at, needs }) => {
		await expect(drawScreen(DialogMisplaced, { part: Dialog[name], at })).rejects.toThrow(
			`Sohedra: <Dialog.${name}> must be placed within <Dialog.${needs}>.`,
		);
	});

	it("throws for a Trigger with neither a Root nor a handle", async () => {
		await expect(drawScreen(DialogMisplaced, { part: Dialog.Trigger })).rejects.toThrow(
			"<Dialog.Trigger>",
		);
	});

	it("tells of a `defaultOpen` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, isOpen } = await drawDialog({ root: { defaultOpen: false } });
		props.root = { defaultOpen: true };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default open state"));
		expect(isOpen()).toBe(false);
	});
});
