import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { byId, classesOf, goBack, isShown, tap } from "../../kit/kit-dialog.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import DialogDetached, { type DetachedDialogApi } from "./fixtures/dialog-detached.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

async function draw(
	props: Partial<ComponentProps<typeof DialogDetached>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const api: DetachedDialogApi = {};
	const page = await render(DialogDetached, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<DetachedDialogApi>, ...page };
}
const file = () => byId("file").text;
const openTriggers = () =>
	["notes", "plan"].filter((id) => classesOf(id).includes("ui-popup-open"));

describe("Triggers away from their dialog", () => {
	it("open the one dialog with their own payload, and only the one used looks open", async () => {
		await draw();
		await tap("plan");
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
		await tap("close");
		await later();
		await tap("notes");
		expect([file(), openTriggers()]).toEqual(["notes.md", ["notes"]]);
	});

	it("move the open dialog from one to the other, and close it with a second tap", async () => {
		const { log } = await draw();
		await tap("notes");
		await tap("plan");
		await later();
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
		await tap("plan");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual([
			"open trigger-press notes",
			"open trigger-press plan",
			"close trigger-press plan",
		]);
	});

	it("get the focus back, each for its own opening", async () => {
		await draw({}, "macOS");
		const desktop = startDesktop();
		for (const id of ["notes", "plan"]) {
			await desktop.focus(byId(id));
			await desktop.press("Enter");
			await later();
			expect(desktop.focused).toBe("close");
			await desktop.press("Escape");
			await later();
			expect(desktop.focused).toBe(id);
		}
	});

	it("do nothing while there is no dialog, and open it once it comes", async () => {
		const { api, rerender } = await draw({ hasDialog: false });
		await tap("notes");
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		await rerender({ hasDialog: true });
		await later();
		expect(isShown("popup")).toBe(false);
		await tap("notes");
		expect([file(), api.handle.isOpen]).toEqual(["notes.md", true]);
	});

	it("leave the dialog open when the one that opened it goes", async () => {
		const { rerender } = await draw();
		await tap("plan");
		await rerender({ files: ["notes"] });
		await later();
		expect(isShown("popup")).toBe(true);
		await goBack();
		expect(isShown("popup")).toBe(false);
	});
});

describe("A dialog's handle", () => {
	it("opens the dialog at a trigger, says so, and closes it", async () => {
		const { log, api } = await draw();
		api.handle.open("plan");
		await later();
		expect([file(), openTriggers(), api.handle.isOpen]).toEqual(["plan.md", ["plan"], true]);
		api.handle.close();
		await later();
		expect([isShown("popup"), api.handle.isOpen]).toEqual([false, false]);
		expect(log).toEqual(["open imperative-action plan", "close imperative-action plan"]);
	});

	it("opens it with a payload of the app's and no trigger", async () => {
		const { log } = await draw();
		await tap("other");
		expect([file(), openTriggers()]).toEqual(["draft.md", []]);
		await goBack();
		await later();
		await tap("notes");
		expect(file()).toBe("notes.md");
		expect(log[0]).toBe("open imperative-action");
	});

	it("says in development that a payload went nowhere while there is no dialog", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await draw({ hasDialog: false });
		await tap("other");
		expect(warned.mock.calls.join()).toContain("while no root using this handle is mounted");
	});

	it("closes with the dialog that the app takes away", async () => {
		const { api, rerender } = await draw();
		await tap("notes");
		await rerender({ hasDialog: false });
		await later();
		expect([isShown("popup"), api.handle.isOpen, openTriggers()]).toEqual([false, false, []]);
	});
});

describe("Dialog with the app's `triggerId`", () => {
	it("belongs to that trigger, and moves to another one with it", async () => {
		const { rerender } = await draw({ open: true, triggerId: "notes" });
		expect([file(), openTriggers()]).toEqual(["notes.md", ["notes"]]);
		await rerender({ triggerId: "plan" });
		await later();
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
	});

	it("starts open at the trigger of `defaultTriggerId`", async () => {
		await draw({ defaultOpen: true, defaultTriggerId: "plan" });
		expect([file(), openTriggers()]).toEqual(["plan.md", ["plan"]]);
	});
});
