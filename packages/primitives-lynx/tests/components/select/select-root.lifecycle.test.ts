import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { SelectRootOpenChangeEventDetails } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawOwned,
	drawPhone,
	highlighted,
	isShown,
	overlayOf,
	selected,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** Has the app keep the popup as it closes, to animate it by itself. */
const keepsPopup = (open: boolean, details: SelectRootOpenChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};
const finishes = (log: readonly string[]) => log.filter((entry) => entry === "closed").length;

describe("Select's opening and closing", () => {
	it("tells of no finished change while it is closed from the start", async () => {
		const { log } = await drawPhone();
		await later();
		expect(log).toEqual([]);
	});

	it("tells once that it is open, and once that it is closed", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		await later();
		expect(log.filter((entry) => entry === "opened")).toHaveLength(1);
		await tapOutside();
		await later();
		expect(log.slice(-2)).toEqual(["close outside-press", "closed"]);
		expect(finishes(log)).toBe(1);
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

	it("leaves the page with its select while it is open", async () => {
		const { log, unmount } = await drawPhone({ defaultOpen: true, defaultValue: "green" });
		unmount();
		vi.runAllTimers();
		expect(log).toEqual(["opened"]);
	});

	it("leaves no timer behind when it goes with work to do", async () => {
		const { log, desktop, unmount } = await drawDesktop({ defaultValue: "green" });
		await desktop.press("Enter");
		await desktop.press("b");
		const before = [...log];
		unmount();
		vi.runAllTimers();
		expect(log).toEqual(before);
		expect(vi.getTimerCount()).toBe(0);
	});

	it("mounts no popup for a value the app gives it", async () => {
		const { rerender } = await drawPhone({ value: "green" });
		await rerender({ value: "blue" });
		expect(byId("value").text).toBe("Blue");
		expect(byId("page").parent!.children).toHaveLength(1);
	});
});

describe("Select's popup kept by the app", () => {
	it("stays mounted until unmount(), which finishes the close once", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		await tap("Green");
		await later(6000);
		expect(isShown("popup")).toBe(true);
		expect(classesOf("popup")).toContain("ui-closed");
		expect(finishes(log)).toBe(0);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("stays mounted also when its trigger closed it", async () => {
		const { api } = await drawPhone({ onOpenChange: keepsPopup, modal: false });
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(true);
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("unmounts by itself on the close after it was opened again", async () => {
		const { log, api } = await drawOwned({ startsOpen: true, onOpenChange: keepsPopup });
		await tap("Small");
		await later();
		expect(isShown("popup")).toBe(true);
		api.setOpen(true);
		await later();
		api.setOpen(false);
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("forgets a request made in a close that the app refused", async () => {
		let refuses = true;
		await drawPhone({
			onOpenChange: (open, details) => {
				if (open || !refuses) return;
				details.preventUnmountOnClose();
				details.cancel();
			},
		});
		await tap("trigger");
		await tapOutside();
		expect(isShown("popup")).toBe(true);
		refuses = false;
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it.each(["now", "later"] as const)(
		"stays when the app applies the close itself, %s",
		async (applies) => {
			const { log, api } = await drawOwned({ startsOpen: true, applies, onOpenChange: keepsPopup });
			await tap("Small");
			await later();
			expect(classesOf("popup")).toContain("ui-closed");
			expect(finishes(log)).toBe(0);
			api.root.unmount();
			await later();
			expect(isShown("popup")).toBe(false);
			expect(finishes(log)).toBe(1);
		},
	);

	it("stays when the app asks for it only during the transition out", async () => {
		await drawPhone({
			onOpenChange: async (open, details) => {
				if (open) return;
				await Promise.resolve();
				details.preventUnmountOnClose();
			},
		});
		await tap("trigger");
		startTransitions();
		await tapOutside();
		await fireEvent(byId("popup"), "transitionend");
		await later(6000);
		expect(isShown("popup")).toBe(true);
	});

	it("takes no tap and no key any more", async () => {
		const { log, desktop } = await drawDesktop({ defaultValue: "green", onOpenChange: keepsPopup });
		await desktop.press("Enter");
		await desktop.press("Escape");
		await later();
		log.length = 0;
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		expect(log).toEqual([]);
		expect(byId("value").text).toBe("Green");
		await expect(tap("Blue")).rejects.toThrow("takes no touches");
	});
});

describe("Select's unmount()", () => {
	it("does nothing while the popup is open, and a later close still unmounts it", async () => {
		const { log, api } = await drawPhone();
		await tap("trigger");
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(true);
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(1);
	});

	it("finishes a close once, together with close() and called again", async () => {
		const { log, api } = await drawPhone({ onOpenChange: keepsPopup });
		await tap("trigger");
		api.root.close();
		api.root.unmount();
		api.root.unmount();
		await later();
		expect(isShown("popup")).toBe(false);
		api.root.unmount();
		await later();
		expect(finishes(log)).toBe(1);
	});

	it("lets the app open it again as the close finishes, and the next close unmount it", async () => {
		let reopens = true;
		const { log, api } = await drawOwned({
			startsOpen: true,
			onOpenChangeComplete: (open) => {
				if (open || !reopens) return;
				reopens = false;
				api.setOpen(true);
			},
		});
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(true);
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(finishes(log)).toBe(2);
	});
});

describe("Select on its way out", () => {
	it("takes no second tap on an item", async () => {
		const taps: unknown[] = [];
		await drawPhone({ onItemTap: (value) => void taps.push(value) });
		await tap("trigger");
		startTransitions();
		await tap("Green");
		expect(isShown("popup")).toBe(true);
		await expect(tap("Blue")).rejects.toThrow("takes no touches");
		expect(taps).toEqual(["green"]);
		expect(byId("value").text).toBe("Green");
	});

	it("keeps its highlight and its mark, whatever the mouse is over", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "green" });
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		startTransitions();
		await desktop.press("Escape");
		expect(classesOf("popup")).toContain("ui-ending-style");
		await desktop.hover(byId("Red"));
		expect(highlighted()).toEqual(["Blue"]);
		expect(selected()).toEqual(["Green"]);
	});

	it("hides its overlay, which on Android would take Back, once it is gone", async () => {
		const { log } = await drawPhone();
		await tap("trigger");
		const overlay = overlayOf("popup");
		expect(overlay.attribute("visible")).toBe(true);
		await tapOutside();
		await later();
		expect(overlay).not.toBeOnTheScreen();
		expect(finishes(log)).toBe(1);
	});
});
