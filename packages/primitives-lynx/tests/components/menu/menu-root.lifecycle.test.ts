import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { MenuRootChangeEventDetails } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	popups,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

/** Has the app keep the popup as it closes, to animate it by itself. */
const keepsPopup = (open: boolean, details: MenuRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};
const finishes = (log: readonly string[]) => log.filter((entry) => entry === "closed").length;

describe("Menu's opening and closing", () => {
	it("tells of no finished change while it is closed from the start", async () => {
		const { log } = await drawPhone();
		await later();
		expect(log).toEqual([]);
	});

	it("tells that it is open once its transition in has ended", async () => {
		const { log } = await drawPhone();
		startTransitions();
		await tap("trigger");
		await later();
		expect(log).toEqual(["open trigger-press"]);
		await fireEvent(byId("popup"), "transitionend");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("stays on the screen until its transition out has ended", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		startTransitions();
		await tapOutside();
		await later();
		expect(classesOf("popup")).toContain("ui-ending-style");
		expect(finishes(log)).toBe(0);
		await fireEvent(byId("popup"), "transitionend");
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("goes after five seconds when Lynx loses the end of a transition", async () => {
		await drawPhone();
		await tap("trigger");
		startTransitions();
		await tapOutside();
		await later(4000);
		expect(isShown("popup")).toBe(true);
		await later(1000);
		expect(isShown("popup")).toBe(false);
	});

	it("takes no second tap on its way out", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		startTransitions();
		await tap("New");
		expect(isShown("popup")).toBe(true);
		await expect(tap("Open")).rejects.toThrow("takes no touches");
		expect(log).not.toContain("Open");
	});

	it("takes no second Enter, no letter and no mouse on its way out", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		startTransitions();
		await desktop.press("Enter");
		expect(classesOf("popup")).toContain("ui-ending-style");
		log.length = 0;
		await desktop.press("Enter");
		await desktop.press(" ");
		await desktop.press("ArrowDown");
		await desktop.press("r");
		await desktop.hover(byId("Delete"));
		expect(log).toEqual([]);
		expect(highlighted()).toEqual([]);
	});

	it("opens again on its way out", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		startTransitions();
		await tap("trigger");
		expect(classesOf("popup")).toContain("ui-ending-style");
		await tap("trigger");
		await later(6000);
		expect(classesOf("popup")).toContain("ui-open");
		expect(finishes(log)).toBe(0);
	});

	it("opens on a Space right after a letter on its trigger, with its popup kept", async () => {
		const { log, desktop } = await drawDesktop({ modal: false, onOpenChange: keepsPopup });
		await desktop.press("Enter");
		await later();
		await desktop.press("Escape");
		await desktop.focus(byId("trigger"));
		log.length = 0;
		await desktop.press("n");
		expect(highlighted()).toEqual([]);
		await desktop.press(" ");
		expect(log).toContain("open trigger-press");
	});

	it("ends closed when an effect of the app's closes it as it opens", async () => {
		const { log, rerender } = await drawPhone({
			open: false,
			onOpenChange: (open) => {
				if (open) {
					queueMicrotask(() => void rerender({ open: false }));
				}
			},
		});
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.at(-1)).not.toBe("opened");
	});

	it("leaves the page with its menu and a submenu open", async () => {
		const { log, unmount } = await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		log.length = 0;
		unmount();
		vi.runAllTimers();
		expect(log).toEqual([]);
	});

	it("leaves no timer behind when it goes with the button down on its trigger", async () => {
		const { desktop, unmount } = await drawDesktop();
		await desktop.hold(byId("trigger"));
		await later(50);
		expect(vi.getTimerCount()).toBeGreaterThan(0);
		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});

	it("leaves no timer behind when it goes with work to do", async () => {
		const { desktop, unmount } = await drawDesktop({ entries: FILE_AND_MORE });
		await desktop.hold(byId("trigger"));
		await desktop.release(byId("trigger"));
		await later();
		await desktop.type("r");
		await desktop.click(byId("Recent"));
		await later(100);
		await desktop.hover(byId("New"));
		await later(100);
		// The name being typed, and the item beside the open submenu.
		expect(vi.getTimerCount()).toBe(2);
		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe("Menu.Portal with `keepMounted`", () => {
	it("keeps the closed items on the page, hidden, and the same ones as it opens", async () => {
		const { log } = await drawPhone({ keepMounted: true, hasBackdrop: true });
		expect([isShown("popup"), isShown("backdrop")]).toEqual([false, false]);
		await tap("trigger");
		const item = byId("New");
		await tap("New");
		await later();
		expect(isShown("New")).toBe(false);
		expect(finishes(log)).toBe(1);
		await tap("trigger");
		expect(byId("New")).toBe(item);
	});

	it("opens on the first item with a key each time", async () => {
		const { desktop } = await drawDesktop({ keepMounted: true });
		for (let i = 0; i < 2; i++) {
			await desktop.press("ArrowDown");
			await later();
			expect([highlighted(), desktop.focused]).toEqual([["New"], "New"]);
			await desktop.press("ArrowDown");
			await desktop.press("Escape");
			await later();
			expect(desktop.focused).toBe("trigger");
		}
	});

	it("keeps a submenu's items too, and opens it again", async () => {
		await drawPhone({
			keepMounted: true,
			entries: [
				{ kind: "submenu", name: "Recent", entries: [{ name: "notes" }], keepMounted: true },
			],
		});
		for (let i = 0; i < 2; i++) {
			await tap("trigger");
			expect(popups()).toEqual(["popup"]);
			await tap("Recent");
			expect(popups()).toEqual(["popup", "Recent popup"]);
			await tap("notes");
			await later();
			expect(popups()).toEqual([]);
		}
	});
});

describe("Menu's popup kept by the app", () => {
	it("stays mounted until unmount(), which finishes the close once", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		await tap("New");
		await later(6000);
		expect(isShown("popup")).toBe(true);
		expect(classesOf("popup")).toContain("ui-closed");
		expect(finishes(log)).toBe(0);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
		api.root.unmount();
		await later();
		expect(finishes(log)).toBe(1);
	});

	it("unmounts by itself on the close after it was opened again", async () => {
		let keeps = true;
		const { log } = await drawPhone({
			modal: false,
			onOpenChange: (open, details) => {
				if (keeps) {
					keepsPopup(open, details);
				}
			},
		});
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(true);
		keeps = false;
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("goes at once with unmount() while its own transition runs, but not while it is open", async () => {
		const { log, api } = await drawPhone();
		await tap("trigger");
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(true);
		startTransitions();
		await tapOutside();
		expect(isShown("popup")).toBe(true);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("goes at once although Lynx lost the end of its transition in", async () => {
		await drawPhone();
		startTransitions();
		await tap("trigger");
		hostApp.answer("boundingClientRect", () => ({ left: 0, top: 0, width: 10, height: 10 }));
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
	});
});
