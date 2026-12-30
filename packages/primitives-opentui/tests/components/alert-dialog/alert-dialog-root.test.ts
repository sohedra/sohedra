import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { AlertDialog } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import DialogMisplaced from "../dialog/fixtures/dialog-misplaced.svelte";
import AlertDialogApp from "./fixtures/alert-dialog-app.svelte";
import AlertDialogInDialog from "./fixtures/alert-dialog-in-dialog.svelte";
import AlertDialogInPopover from "./fixtures/alert-dialog-in-popover.svelte";

const NOTES = "trigger notes.txt";
const PLAN = "trigger plan.md";

const draw = (props: ComponentProps<typeof AlertDialogApp> = {}) =>
	drawScreen(AlertDialogApp, props);

describe("AlertDialog.Root", () => {
	it("opens from its triggers, with what each is for, and closes with its Close or Escape", async () => {
		const { log, click, press, linesOf, focused } = await draw();
		await click(PLAN);
		expect(linesOf("popup")![0]).toBe("Delete plan.md?");
		expect(linesOf(PLAN)).toEqual(["plan.md ▲"]);
		expect(focused()).toBe("keep");
		await press("Enter");
		expect(linesOf("popup")).toBeNull();
		expect(focused()).toBe(PLAN);
		await click(NOTES);
		expect(linesOf("popup")![0]).toBe("Delete notes.txt?");
		await press("Escape");
		expect(focused()).toBe(NOTES);
		expect(log).toEqual([
			"true:trigger-press",
			"false:close-press",
			"true:trigger-press",
			"false:escape-key",
		]);
	});

	it.each(["backdrop", "viewport", "nothing"] as const)(
		"stays open on a press beside it, which the page doesn't hear, with %s around it",
		async (cover) => {
			const { log, click, act, mouse, linesOf } = await draw({
				cover,
				root: { defaultOpen: true },
			});
			await act(() => mouse.click(39, 19));
			await click("after");
			await click(NOTES);
			expect(linesOf("popup")).not.toBeNull();
			expect(log).toEqual([]);
			await click("delete");
			expect(log).toHaveLength(1);
		},
	);

	it("keeps Tab in it", async () => {
		const { click, press, focused } = await draw();
		await click(NOTES);
		await press("Tab");
		expect(focused()).toBe("delete");
		await press("Tab");
		expect(focused()).toBe("keep");
		await press("Tab", { shift: true });
		expect(focused()).toBe("delete");
	});

	it("follows `open`, and stays open when the app cancels the close", async () => {
		const held = await draw({ root: { open: true } });
		expect(held.linesOf("popup")).not.toBeNull();
		held.props.root = { open: false };
		await held.act();
		expect(held.linesOf("popup")).toBeNull();
		const { app, press, click, linesOf } = await draw({
			root: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.cancel();
					}
				},
			},
		});
		await click(PLAN);
		await press("Escape");
		await click("keep");
		expect(linesOf("popup")).not.toBeNull();
		expect(app.handle.isOpen).toBe(true);
	});

	it("opens and closes from code, and unmounts when the app says so", async () => {
		const completed: boolean[] = [];
		const { log, app, act, linesOf } = await draw({
			root: {
				onOpenChange: (open, details) => {
					if (!open) {
						details.preventUnmountOnClose();
					}
				},
				onOpenChangeComplete: (open) => void completed.push(open),
			},
		});
		await act(() => app.handle.openWithPayload("all"));
		expect(linesOf("popup")![0]).toBe("Delete all?");
		await act(app.close);
		expect(linesOf("popup")).not.toBeNull();
		expect(completed).toEqual([true]);
		await act(app.unmount);
		expect(linesOf("popup")).toBeNull();
		expect(completed).toEqual([true, false]);
		expect(log).toEqual(["true:imperative-action", "false:imperative-action"]);
	});

	it("in a dialog is told so, tells that one, and closes alone", async () => {
		const { log, click, act, mouse, press, linesOf } = await drawScreen(AlertDialogInDialog, {});
		await click(PLAN);
		expect(linesOf("popup")![1]).toBe("In a dialog");
		expect(linesOf("state")).toEqual(["asking"]);
		await act(() => mouse.click(39, 19));
		expect(log).toEqual(["true:trigger-press"]);
		await press("Escape");
		expect(linesOf("popup")).toBeNull();
		expect(linesOf("dialog")).not.toBeNull();
		expect(linesOf("state")).toEqual(["-"]);
		await press("Escape");
		expect(log).toEqual(["true:trigger-press", "false:escape-key", "dialog:false:escape-key"]);
	});
});

describe("AlertDialog.Root in a popover", () => {
	it("keeps that open, by a press beside it and as focus goes into it, and closes alone", async () => {
		const { log, click, focus, press, act, mouse, linesOf, focused } = await drawScreen(
			AlertDialogInPopover,
			{},
		);
		await click("files");
		await focus(NOTES);
		await press("Enter");
		log.length = 0;
		await act(() => mouse.click(39, 19));
		expect(linesOf("popup")).not.toBeNull();
		expect(log).toEqual([]);
		await press("Escape");
		expect(linesOf("popup")).toBeNull();
		expect(linesOf("panel")).not.toBeNull();
		expect(focused()).toBe(NOTES);
		expect(log).toEqual(["false:escape-key"]);
	});
});

describe("AlertDialog's parts", () => {
	it("throw outside a Root", async () => {
		for (const part of [AlertDialog.Portal, AlertDialog.Popup, AlertDialog.Close]) {
			await expect(drawScreen(DialogMisplaced, { part })).rejects.toThrow("must be placed within");
		}
		await expect(drawScreen(DialogMisplaced, { part: AlertDialog.Trigger })).rejects.toThrow(
			"Trigger",
		);
	});
});
