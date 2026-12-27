import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	selected,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const names = (...labels: string[]) => labels.map((label) => ({ value: label, label }));

/** What onItemHighlighted told: the value, the reason and the index. */
function followHighlights() {
	const told: unknown[][] = [];
	return {
		told,
		onItemHighlighted: (value: unknown, details: { reason: string; index: number }) => {
			told.push([value, details.reason, details.index]);
		},
	};
}

describe("A press on a select's item", () => {
	it("calls the app's handler once, on a tap and on a key", async () => {
		const taps: unknown[] = [];
		const { desktop } = await drawDesktop({
			multiple: true,
			onItemTap: (value) => void taps.push(value),
		});
		await desktop.press("ArrowDown");
		await tap("Green");
		expect(taps).toEqual(["green"]);
		await desktop.press("Enter");
		expect(taps).toEqual(["green", "red"]);
	});

	it("takes nothing and leaves the popup open once the app's handler stops it", async () => {
		const { log } = await drawPhone({
			onItemTap: (_value, event) => {
				(event as { preventSohedraHandler?(): void }).preventSohedraHandler?.();
			},
		});
		await tap("trigger");
		await tap("Green");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("takes nothing with the right button", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.rightClick(byId("Green"));
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened"]);
	});

	it("takes nothing when the finger scrolls the list from it, and leaves the highlight", async () => {
		const { log } = await drawPhone({ defaultValue: "green" });
		await tap("trigger");
		await fireEvent(byId("Green"), "touchstart");
		await fireEvent(byId("Green"), "touchmove");
		// Lynx ends the touch so once a scroll view takes it over, and sends no tap.
		await fireEvent(byId("Green"), "touchcancel");
		await later();
		expect(highlighted()).toEqual(["Green"]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});
});

describe("onItemHighlighted", () => {
	it("tells of the selected item as it opens, and of none as it closes", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawPhone({ defaultValue: "green", onItemHighlighted });
		await tap("trigger");
		expect(told).toEqual([["green", "none", 1]]);
		await tap("Blue");
		await later();
		expect(told).toEqual([
			["green", "none", 1],
			[undefined, "none", -1],
		]);
	});

	it("tells of each item that a key goes to", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ onItemHighlighted });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(told).toEqual([
			["red", "none", 0],
			["green", "keyboard", 1],
			[undefined, "none", -1],
		]);
	});

	it("tells of an item that typing found as one that a key went to", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({
			options: names("Apple", "Banana"),
			onItemHighlighted,
		});
		await desktop.press("ArrowDown");
		told.length = 0;
		await desktop.type("b");
		expect(told).toEqual([["Banana", "keyboard", 1]]);
	});
});

describe("The mouse over a select's items", () => {
	// No item listens to the mouse on Lynx.
	it.fails("highlights and focuses the item it moves over", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		expect(highlighted()).toEqual(["Green"]);
		expect(desktop.focused).toBe("Green");
	});

	// No item listens to the mouse on Lynx.
	it.fails("moves the highlight from one item to the next without a moment of none", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Green"));
		await desktop.hover(byId("Blue"));
		expect(told).toEqual([
			["green", "pointer", 1],
			["blue", "pointer", 2],
		]);
	});

	// No item listens to the mouse on Lynx.
	it.fails("takes the highlight away as it leaves the list or the window, so Enter takes nothing", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { log, desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Green"));
		await desktop.hover(null);
		expect(told).toEqual([
			["green", "pointer", 1],
			[undefined, "pointer", -1],
		]);
		expect(desktop.focused).toBe("popup");
		await desktop.press("Enter");
		expect(log).toEqual(["opened"]);
	});

	// No item listens to the mouse on Lynx.
	it.fails("hands the highlight to the keys, and takes it back with its next move", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Green"));
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Blue"]);
		await desktop.hover(byId("Red"));
		expect(highlighted()).toEqual(["Red"]);
		await desktop.press("Enter");
		expect(byId("value").text).toBe("Red");
	});

	it("leaves the keys their highlight when a key scrolls another item under it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		// Lynx says that the mouse is over the item now, though it didn't move.
		await fireEvent(byId("Black"), "mouseenter");
		expect(highlighted()).toEqual(["Green"]);
	});

	it("scrolls to no item it is over", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await later();
		const scroll = vi.fn();
		hostApp.answer("scrollIntoView", scroll);
		await desktop.hover(byId("Black"));
		await later();
		expect(scroll).not.toHaveBeenCalled();
	});
});

describe("One press from the trigger to an item", () => {
	// The trigger opens on a whole press, and nothing hears the button's release.
	it.fails("opens the select and takes the item the button is released on", async () => {
		await drawDesktop();
		await fireEvent(byId("trigger"), "mousedown");
		await later(400);
		expect(isShown("popup")).toBe(true);
		await fireEvent(byId("Green"), "mouseup");
		expect(selected()).toEqual(["Green"]);
	});

	// The trigger opens on a whole press, and nothing hears the button's release.
	it.fails("closes the select again when the button is released outside it", async () => {
		const { log } = await drawDesktop();
		await fireEvent(byId("trigger"), "mousedown");
		await later(400);
		expect(isShown("popup")).toBe(true);
		await fireEvent(byId("page"), "mouseup");
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close cancel-open");
	});
});
