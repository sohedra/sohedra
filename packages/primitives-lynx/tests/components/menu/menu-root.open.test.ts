import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Menu opened by a tap", () => {
	it("shows its items, none of them highlighted", async () => {
		const { log } = await drawPhone();
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		await later();
		expect(items()).toEqual(["New", "Open", "Rename", "Delete"]);
		expect(highlighted()).toEqual([]);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("closes on a second tap on the trigger of one that isn't modal", async () => {
		const { log } = await drawPhone({ modal: false });
		await tap("trigger");
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["open trigger-press", "opened", "close trigger-press", "closed"]);
	});

	it("opens again after a tap over its covered trigger closed it", async () => {
		await drawPhone();
		await tap("trigger");
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(false);
		await tap("trigger");
		expect(isShown("popup")).toBe(true);
	});

	it("opens without items", async () => {
		await drawPhone({ entries: [] });
		await tap("trigger");
		await later();
		expect([isShown("popup"), items()]).toEqual([true, []]);
	});

	it.each([
		{ what: "the menu", props: { disabled: true } },
		{ what: "the trigger", props: { trigger: { disabled: true } } },
	])("stays closed while $what is off", async ({ props }) => {
		const { log } = await drawPhone(props);
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
		expect(classesOf("trigger")).toContain("ui-disabled");
	});

	it("stays closed once the app's handler on the trigger stops the tap", async () => {
		const { log } = await drawPhone({
			trigger: { ontap: (event) => event.preventSohedraHandler() },
		});
		await tap("trigger");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});
});

describe("Menu opened with a key", () => {
	it.each([
		{ key: "ArrowDown", reason: "list-navigation" },
		{ key: "Enter", reason: "trigger-press" },
		{ key: " ", reason: "trigger-press" },
	])("starts on the first item with $key, and presses nothing", async ({ key, reason }) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["New"], "New"]);
		expect(log).toEqual([`open ${reason}`, "opened"]);
	});

	it("starts on the last item with ArrowUp, and scrolls to it", async () => {
		const { desktop } = await drawDesktop();
		const scrolledTo: unknown[] = [];
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolledTo.push(element.attribute("data-testid"));
		});
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["Delete"], "Delete"]);
		expect(scrolledTo.at(-1)).toBe("Delete");
	});

	it.each([
		{ key: "ArrowDown", name: "b" },
		{ key: "ArrowUp", name: "c" },
	])("starts on $name with $key, past the items that are off", async ({ key, name }) => {
		const { desktop } = await drawDesktop({
			entries: [
				{ name: "a", disabled: true },
				{ name: "b" },
				{ name: "c" },
				{ name: "d", disabled: true },
			],
		});
		await desktop.press(key);
		expect(highlighted()).toEqual([name]);
	});

	it.each([
		{ direction: "ltr", key: "ArrowRight", other: "ArrowLeft" },
		{ direction: "rtl", key: "ArrowLeft", other: "ArrowRight" },
	] as const)("opens a horizontal one with $key, $direction", async ({ direction, key, other }) => {
		const { desktop } = await drawDesktop({ orientation: "horizontal", direction });
		await desktop.press("ArrowDown");
		expect(isShown("popup")).toBe(false);
		await desktop.press(key);
		await later();
		expect(highlighted()).toEqual(["New"]);
		await desktop.press("Escape");
		await later();
		await desktop.press(other);
		await later();
		expect(highlighted()).toEqual(["Delete"]);
	});

	it.each(["ArrowRight", "Tab", "a", "Escape"])("stays closed with %s", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it.each([
		{ what: "the menu", props: { disabled: true } },
		{ what: "the trigger", props: { trigger: { disabled: true } } },
	])("stays closed while $what is off", async ({ props }) => {
		const { log, desktop, rerender } = await drawDesktop();
		await rerender(props);
		expect(byId("trigger").attribute("focusable")).toBe(false);
		// It takes no focus, but still has the one from before.
		expect(desktop.focused).toBe("trigger");
		for (const key of ["ArrowDown", "Enter", " "]) {
			await desktop.press(key);
		}
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});

	it("opens nothing once the app's handler on the trigger stops the key", async () => {
		const { desktop } = await drawDesktop({
			trigger: { onkeydown: (event) => event.preventSohedraHandler() },
		});
		for (const key of ["ArrowDown", "Enter", " "]) {
			await desktop.press(key);
		}
		expect(isShown("popup")).toBe(false);
	});

	it("starts without the highlight that Escape left", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowUp");
		await desktop.press("Escape");
		await later();
		await desktop.click(byId("trigger"));
		await later();
		expect([isShown("popup"), highlighted()]).toEqual([true, []]);
	});
});

describe("Menu with `open` from the app", () => {
	it("opens and closes with the prop, and tells the app only that it is done", async () => {
		const { log, rerender } = await drawPhone({ open: false });
		await rerender({ open: true });
		expect(isShown("popup")).toBe(true);
		await rerender({ open: false });
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["opened", "closed"]);
	});

	it("is open from the start with `defaultOpen`, and then closes by itself", async () => {
		const { log } = await drawPhone({ defaultOpen: true });
		expect(isShown("popup")).toBe(true);
		await tap("Open");
		expect(isShown("popup")).toBe(false);
		expect(log).toEqual(["opened", "Open", "close item-press", "closed"]);
	});

	it("stays closed with `open` off, whatever `defaultOpen` says", async () => {
		await drawPhone({ open: false, defaultOpen: true });
		expect(isShown("popup")).toBe(false);
	});

	it("stays closed when the app refuses the opening, and its trigger doesn't look open", async () => {
		await drawPhone({ onOpenChange: (_open, details) => details.cancel() });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		expect(classesOf("trigger")).not.toContain("ui-popup-open");
	});

	it("stays as it is while the app doesn't take a change over", async () => {
		const { rerender } = await drawPhone({ open: false, appliesOpen: false });
		await tap("trigger");
		await later();
		expect(isShown("popup")).toBe(false);
		await rerender({ open: true });
		await tap("Open");
		await tapOutside();
		await later();
		expect(isShown("popup")).toBe(true);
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
		await tap("New");
		expect(told).toEqual(["true true tap", "false true tap"]);
	});

	it("highlights nothing for the app's own opening after one with a key", async () => {
		const { desktop, rerender } = await drawDesktop({ open: false });
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		await rerender({ open: true });
		await later();
		expect([isShown("popup"), highlighted()]).toEqual([true, []]);
	});

	it("gives the focus back to what had it before the app opened the menu", async () => {
		const { desktop, rerender } = await drawDesktop({ open: false });
		await desktop.focus(byId("save"));
		await rerender({ open: true });
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("Escape");
		await later();
		expect(desktop.focused).toBe("save");
	});
});
