import { describe, expect, it, vi } from "vitest";

import type { DialogRootChangeEventDetails } from "../../../src/index.js";
import { drawDialog } from "../../kit/kit-dialog.js";

describe("Dialog.Root", () => {
	it("opens and closes with the mouse, over the app", async () => {
		const { log, click, isOpen, linesOf, screen } = await drawDialog({ field: false });
		expect(isOpen()).toBe(false);
		expect(linesOf("trigger")).toEqual(["Rename ▼"]);
		await click("trigger");
		expect(linesOf("trigger")).toEqual(["Rename ▲"]);
		expect(screen().slice(0, 12)).toEqual([
			"Before",
			"╭────────╮",
			"│Rename ▲│",
			"╰────────╯",
			"",
			"               ╭───────────────────╮",
			"               │Rename the file    │",
			"               │It keeps its place.│",
			"               │Save               │",
			"               │Cancel             │",
			"               ╰───────────────────╯",
			"",
		]);
		await click("cancel");
		expect(isOpen()).toBe(false);
		expect(log).toEqual(["true:trigger-press", "false:close-press"]);
	});

	it.each(["Enter", "Space"] as const)("opens and closes with %s", async (key) => {
		const { log, focus, press, isOpen, focused } = await drawDialog();
		await focus("trigger");
		await press(key);
		expect(isOpen()).toBe(true);
		await focus("cancel");
		await press(key);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe("trigger");
		expect(log).toEqual(["true:trigger-press", "false:close-press"]);
	});

	it("tells what each change came from: the event and the trigger", async () => {
		const told: unknown[][] = [];
		const onOpenChange = (_: boolean, { event, trigger }: DialogRootChangeEventDetails) => {
			const by = event && ("name" in event ? event.name : event.type);
			told.push([by, trigger?.renderable?.id]);
		};
		const { app, act, click, focus, press } = await drawDialog({ root: { onOpenChange } });
		await click("trigger");
		await press("Escape");
		await focus("trigger");
		await press("Enter");
		await act(app.close);
		expect(told).toEqual([
			["up", "trigger"],
			["escape", "trigger"],
			["return", "trigger"],
			[undefined, "trigger"],
		]);
	});

	it("starts open with `defaultOpen`, tells nothing of it, and closes by itself", async () => {
		const { log, press, isOpen } = await drawDialog({ root: { defaultOpen: true } });
		expect(isOpen()).toBe(true);
		expect(log).toEqual([]);
		await press("Escape");
		expect(isOpen()).toBe(false);
	});

	it("follows `open`, and tells nothing of what the app does", async () => {
		const { log, props, act, isOpen } = await drawDialog({ open: false });
		props.open = true;
		await act();
		expect(isOpen()).toBe(true);
		props.open = false;
		await act();
		expect(isOpen()).toBe(false);
		expect(log).toEqual([]);
	});

	it("keeps the `open` that the app holds on to, whatever is pressed", async () => {
		const { log, click, press, isOpen, linesOf } = await drawDialog({
			open: true,
			keepsOpen: true,
		});
		await click("cancel");
		await press("Escape");
		await click("backdrop");
		expect(isOpen()).toBe(true);
		expect(linesOf("trigger")).toEqual(["Rename ▲"]);
		expect(log).toEqual(["false:close-press", "false:escape-key", "false:outside-press"]);
	});

	it("stays closed when the app cancels the opening, and open when it cancels a close", async () => {
		let cancels = true;
		const { log, click, press, isOpen, focused } = await drawDialog({
			root: {
				onOpenChange: (_, details) => {
					if (cancels) {
						details.cancel();
					}
				},
			},
		});
		await click("trigger");
		expect(isOpen()).toBe(false);
		cancels = false;
		await click("trigger");
		cancels = true;
		await press("Escape");
		await click("cancel");
		await click("backdrop");
		expect(isOpen()).toBe(true);
		cancels = false;
		await press("Escape");
		expect(isOpen()).toBe(false);
		expect(focused()).toBe("trigger");
		expect(log).toHaveLength(6);
	});

	it("closes with close(), and once only", async () => {
		const { log, app, act, openByMouse, isOpen, focused } = await drawDialog();
		await openByMouse();
		await act(app.close);
		await act(app.close);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe("trigger");
		expect(log).toEqual(["false:imperative-action"]);
	});

	it("is opened and closed by its trigger, when the page beside it can be used", async () => {
		const { log, click, isOpen } = await drawDialog({
			root: { modal: false },
			backdrop: false,
			viewport: false,
			popup: { top: 5 },
		});
		await click("trigger");
		expect(isOpen()).toBe(true);
		await click("trigger");
		expect(isOpen()).toBe(false);
		expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
	});
});

describe("Dialog.Trigger", () => {
	it("opens nothing while it is disabled, and takes no focus", async () => {
		const { props, act, log, click, focus, press, isOpen, focused } = await drawDialog({
			trigger: { disabled: true },
		});
		await click("trigger");
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(isOpen()).toBe(false);
		expect(log).toEqual([]);
		props.trigger = { disabled: false };
		await act();
		await click("trigger");
		expect(isOpen()).toBe(true);
	});

	it("opens on a whole press with the main button alone", async () => {
		const { act, mouse, boxOf, isOpen } = await drawDialog();
		const [x, y] = boxOf("trigger");
		await act(() => mouse.click(x + 1, y + 1, 2));
		expect(isOpen()).toBe(false);
		await act(() => mouse.pressDown(x + 1, y + 1));
		expect(isOpen()).toBe(false);
		await act(() => mouse.release(x + 1, y + 1));
		expect(isOpen()).toBe(true);
	});

	it("runs the app's own `onPress` first, which can keep the dialog closed", async () => {
		const onPress = vi.fn((event) => event.preventSohedraHandler());
		const { click, isOpen, props } = await drawDialog({ trigger: { onPress } });
		await click("trigger");
		expect(onPress).toHaveBeenCalledOnce();
		expect(isOpen()).toBe(false);
		props.trigger = { onPress: () => {} };
		await click("trigger");
		expect(isOpen()).toBe(true);
	});
});

describe("Dialog.Close", () => {
	it("closes nothing while it is disabled, and Tab passes it", async () => {
		const { log, focus, press, click, isOpen, focused } = await drawDialog({
			root: { defaultOpen: true },
			close: { disabled: true },
		});
		await click("cancel");
		await focus("save");
		await press("Tab");
		expect(focused()).toBe("name");
		expect(isOpen()).toBe(true);
		expect(log).toEqual([]);
	});

	it("runs the app's own `onPress` first, which can keep the dialog open", async () => {
		const { props, click, isOpen } = await drawDialog({
			root: { defaultOpen: true },
			close: { onPress: (event) => event.preventSohedraHandler() },
		});
		await click("cancel");
		expect(isOpen()).toBe(true);
		props.close = {};
		await click("cancel");
		expect(isOpen()).toBe(false);
	});
});
