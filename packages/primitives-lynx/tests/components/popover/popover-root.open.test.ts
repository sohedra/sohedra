import type { LynxElement, LynxEvent } from "@sohedra/svelte-lynx";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	isShown,
	type PopoverPageProps,
	tap,
	tapOutside,
} from "../../kit/kit-popover.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

type OnOpenChange = NonNullable<PopoverPageProps["onOpenChange"]>;

describe("Popover opened from its trigger", () => {
	it("opens on a tap and closes on the next one", async () => {
		const { log } = await drawPhone();
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(true);
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
	});

	it.each(["Enter", " "])("opens on a desktop's %j, and says so once", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("opens on a click, not on another button of the mouse", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.rightClick(byId("trigger"));
		expect(isShown("popup")).toBe(false);
		await desktop.click(byId("trigger"));
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it.each(["Enter", " "])("presses nothing in it while %j is held", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect(desktop.focused).toBe("copy");
		await desktop.press(key, { repeat: true });
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("tells the app of the event and of the trigger", async () => {
		const seen: unknown[] = [];
		let trigger: LynxElement | null = null;
		const { api } = await drawPhone({
			trigger: {
				[createAttachmentKey()]: (element: LynxElement) => {
					trigger = element;
				},
			},
			onOpenChange: (_open, { event, trigger: own }) => {
				seen.push([(event as LynxEvent | undefined)?.type, own === trigger]);
			},
		});
		await tap("trigger");
		api.root.close();
		expect(seen).toEqual([
			["tap", true],
			[undefined, true],
		]);
	});

	it("gives the app's popup the payload of its trigger", async () => {
		await drawPhone({ trigger: { payload: "budget.xls" } });
		await tap("trigger");
		expect(byId("title").text).toBe("Share budget.xls");
	});

	it("follows a new payload while it is open", async () => {
		const { rerender } = await drawPhone();
		await tap("trigger");
		await rerender({ trigger: { payload: "renamed.pdf" } });
		expect(byId("title").text).toBe("Share renamed.pdf");
	});

	it("stays closed while its trigger is disabled, for a tap and for a key", async () => {
		const { log, desktop, rerender } = await drawDesktop({ trigger: { disabled: true } });
		await desktop.click(byId("trigger"));
		expect(byId("trigger").attribute("focusable")).toBe(false);
		await rerender({ trigger: { disabled: false } });
		await desktop.focus(byId("trigger"));
		await rerender({ trigger: { disabled: true } });
		await desktop.press("Enter");
		expect([isShown("popup"), log]).toEqual([false, []]);
		expect(classesOf("trigger")).toContain("ui-disabled");
	});

	it("runs the app's own handler first, which can keep it closed", async () => {
		const { log } = await drawPhone({
			trigger: { ontap: (event) => event.preventSohedraHandler() },
		});
		await tap("trigger");
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("stays closed when the app refuses", async () => {
		const onOpenChange = vi.fn<OnOpenChange>((_open, details) => details.cancel());
		const { log } = await drawPhone({ onOpenChange });
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press"]]);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});
});

describe("Popover opened by the app", () => {
	it("starts open with `defaultOpen`, and closes as any other", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		expect(isShown("popup")).toBe(true);
		await tapOutside();
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["opened", "close outside-press", "closed"]]);
	});

	it("follows the app's `open`, which asks nobody", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await rerender({ open: true });
		await later();
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["opened", "closed"]]);
	});

	it("shows what the app makes of its `open`", async () => {
		const { log } = await drawPhone({ open: false, appliesOpen: false });
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["open trigger-press"]]);
	});

	it("stays open when the app doesn't take the close over", async () => {
		const { log } = await drawPhone({ open: true, appliesOpen: false });
		await tap("done");
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["opened", "close close-press"]]);
	});

	it("closes on a tap on its trigger after the app opened it", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await tap("trigger");
		await tap("trigger");
		await later();
		await rerender({ open: true });
		await later();
		log.length = 0;
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, ["close trigger-press", "closed"]]);
	});

	it("shows without a trigger what the app opens it for", async () => {
		await drawPhone({ hasTrigger: false, open: true });
		expect(byId("title").text).toBe("Share nothing");
	});
});
