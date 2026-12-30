import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	drawDesktop,
	drawOwned,
	drawPhone,
	highlighted,
	isShown,
	items,
	selected,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { COLORS } from "./fixtures/app-select.svelte";

holdTimers();

const firstOff = COLORS.map((color, index) => ({ ...color, disabled: index === 0 }));
const allOff = COLORS.map((color) => ({ ...color, disabled: true }));

describe("Select opened by a tap", () => {
	it("closes on a second tap on the trigger, and stays closed", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
	});

	it("closes on a tap over its covered trigger while modal, and stays closed", async () => {
		await drawPhone();
		await tap("trigger");
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("highlights nothing without a value", async () => {
		await drawPhone();
		await tap("trigger");
		await later();
		expect(items()).toEqual(["Red", "Green", "Blue", "Black"]);
		expect(highlighted()).toEqual([]);
	});

	it("highlights the selected item", async () => {
		await drawPhone({ defaultValue: "blue" });
		await tap("trigger");
		expect(highlighted()).toEqual(["Blue"]);
	});

	it("opens without items", async () => {
		await drawPhone({ options: [] });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(items()).toEqual([]);
	});

	it("takes no tap on any item while all are off, and stays open", async () => {
		const { log } = await drawPhone({ options: allOff });
		await tap("trigger");
		for (const color of items()) {
			await tap(color);
		}
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(isShown("popup")).toBe(true);
	});

	it("opens for something in the select that opens it as it comes on the page", async () => {
		const { log } = await drawOwned({ opensAsItAttaches: true });
		await later();
		expect(items()).toEqual(["Small", "Medium", "Large"]);
		expect(log).toEqual(["opened"]);
	});
});

describe("Select opened with a key", () => {
	it.each([
		{ key: "ArrowDown", reason: "list-navigation" },
		{ key: "Enter", reason: "trigger-press" },
		{ key: " ", reason: "trigger-press" },
	])("starts on the first item with $key, and takes nothing", async ({ key, reason }) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect(highlighted()).toEqual(["Red"]);
		expect(desktop.focused).toBe("Red");
		expect(selected()).toEqual([]);
		expect(log).toEqual([`open ${reason}`, "opened"]);
	});

	it("starts on the last item with ArrowUp, and scrolls to it", async () => {
		const { desktop } = await drawDesktop();
		const scrolledTo: unknown[] = [];
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolledTo.push(element.attribute("data-testid"));
		});
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Black"]);
		expect(desktop.focused).toBe("Black");
		expect(scrolledTo.at(-1)).toBe("Black");
	});

	it.each(["ArrowDown", "ArrowUp", "Enter"])("starts on the selected item with %s", async (key) => {
		const { desktop } = await drawDesktop({ defaultValue: "green" });
		await desktop.press(key);
		await later();
		expect(highlighted()).toEqual(["Green"]);
		expect(desktop.focused).toBe("Green");
	});

	it("skips a first item that is off", async () => {
		const { desktop } = await drawDesktop({ options: firstOff });
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Green"]);
	});

	it("keeps the focus in a select without items, where keys do nothing", async () => {
		const { log, desktop } = await drawDesktop({ options: [] });
		await desktop.press("Enter");
		await later();
		for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "Enter"]) {
			await desktop.press(key);
		}
		expect(desktop.focused).toBe("popup");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("takes nothing with a key while all items are off, and keeps the focus", async () => {
		const { log, desktop } = await drawDesktop({ options: allOff });
		await desktop.press("Enter");
		await later();
		for (const key of ["ArrowDown", "Enter", " "]) {
			await desktop.press(key);
		}
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(["popup", ...items()]).toContain(desktop.focused);
	});
});

describe("Select opened with the mouse", () => {
	it("goes to the first item with the first arrow, without a value", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Red"]);
	});

	it("goes to the last item with an ArrowUp, without a value", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["Black"], "Black"]);
	});

	it("doesn't start on the last item because an ArrowUp opened it before", async () => {
		const { desktop, rerender } = await drawDesktop({ value: "green" });
		await desktop.press("ArrowUp");
		await desktop.press("Escape");
		await later();
		await rerender({ value: null });
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
	});

	it("starts without the highlight that Escape left", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Green"]);
		await desktop.press("Escape");
		await later();
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
	});

	it("stays closed on a right click", async () => {
		const { desktop } = await drawDesktop();
		await desktop.rightClick(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
	});
});

describe("Select with `open` from the app", () => {
	it("opens and closes with the prop", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await rerender({ open: true });
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		expect(isShown("popup")).toBe(false);
		// The app knows of its own changes.
		expect(log).toEqual(["opened", "closed"]);
	});

	it("closes by itself when it was only open at first", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		await tap("Green");
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["opened", '"green" item-press', "close item-press", "closed"]);
	});

	it("stays closed with `open` off, whatever `defaultOpen` says", async () => {
		await drawPhone({ open: false, defaultOpen: true });
		expect(isShown("popup")).toBe(false);
	});

	it("stays open when the app refuses the close", async () => {
		const { log } = await drawPhone({
			defaultOpen: true,
			onOpenChange: (_open, details) => details.cancel(),
		});
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["opened", "close outside-press"]);
	});

	it("stays open when the app doesn't take the close over", async () => {
		await drawOwned({ startsOpen: true, applies: "never" });
		await tapOutside();
		await tap("Small");
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it("stays closed when the app refuses the opening, and its trigger doesn't look open", async () => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(byId("trigger").attribute("class")).not.toContain("ui-popup-open");
	});

	it("tells the app which trigger opened and closed it, and by which event", async () => {
		const told: string[] = [];
		const { api } = await drawPhone({
			onOpenChange: (open, { trigger, event }) => {
				const { type } = event as { type: string };
				told.push(`${open} ${trigger === api.trigger} ${type}`);
			},
		});
		await tap("trigger");
		await tap("Red");
		expect(told).toEqual(["true true tap", "false true tap"]);
	});

	it("closes through close(), which does nothing while it is closed", async () => {
		const { log, api } = await drawPhone();
		api.root.close();
		await later();
		expect(log).toEqual([]);
		await tap("trigger");
		api.root.close();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close imperative-action", "closed"]);
	});
});
