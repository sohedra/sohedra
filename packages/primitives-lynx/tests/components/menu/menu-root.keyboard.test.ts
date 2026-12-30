import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { focusMoved } from "../../kit/kit-focus.js";
import {
	byId,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	layOutItems,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

const named = (...names: string[]): AppEntry[] => names.map((name) => ({ name }));

/** The items Lynx was asked to scroll to, and how. */
function followScrolls() {
	const scrolls: string[] = [];
	hostApp.answer("scrollIntoView", ({ scrollIntoViewOptions }, element) => {
		const { block } = scrollIntoViewOptions as { block: string };
		scrolls.push(`${String(element.attribute("data-testid"))} ${block}`);
	});
	return scrolls;
}

describe("Menu's keys in the open popup", () => {
	it("move by one item with the arrows, and the focus with them", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Open"], "Open"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["Open"], "Open"]);
	});

	it("go around at both ends", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Delete"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["New"]);
	});

	it("stop at both ends without `loopFocus`", async () => {
		const { desktop } = await drawDesktop({ loopFocus: false });
		await desktop.press("Enter");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["New"]);
		await desktop.press("End");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Delete"]);
	});

	it.each([
		{ key: "ArrowDown", name: "New", loopFocus: true },
		{ key: "ArrowUp", name: "Delete", loopFocus: true },
		{ key: "ArrowDown", name: "New", loopFocus: false },
		{ key: "ArrowUp", name: "Delete", loopFocus: false },
	])(
		"start on $name with $key after a click opened it, `loopFocus` $loopFocus",
		async ({ key, name, loopFocus }) => {
			const { desktop } = await drawDesktop({ loopFocus });
			await desktop.click(byId("trigger"));
			await later();
			expect([highlighted(), desktop.focused]).toEqual([[], "popup"]);
			await desktop.press(key);
			expect([highlighted(), desktop.focused]).toEqual([[name], name]);
		},
	);

	it("go to the first and the last item with Home and End, though they are off", async () => {
		const { desktop } = await drawDesktop({
			entries: [
				{ name: "a", disabled: true },
				{ name: "b" },
				{ name: "c" },
				{ name: "d", disabled: true },
			],
		});
		await desktop.press("Enter");
		expect(highlighted()).toEqual(["b"]);
		const scrolls = followScrolls();
		await desktop.press("End");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
		await desktop.press("Home");
		expect([highlighted(), desktop.focused]).toEqual([["a"], "a"]);
		expect(scrolls).toEqual(["d center", "a center"]);
	});

	it("pass over the labels and the lines between sections, to every kind of item", async () => {
		const { desktop } = await drawDesktop({
			entries: [
				{ kind: "section", name: "Edit", entries: named("Copy") },
				{ kind: "setting", name: "Wrap" },
				{ kind: "choice", name: "Sort", options: ["Date", "Size"] },
				{ kind: "submenu", name: "Share", entries: named("Mail") },
			],
		});
		const seen: unknown[] = [];
		for (const key of ["Enter", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"]) {
			await desktop.press(key);
			seen.push(desktop.focused);
		}
		expect(seen).toEqual(["Copy", "Wrap", "Date", "Size", "Share"]);
	});

	it.each(["Enter", " "])("press the item with %j once, and close the menu", async (key) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press(key);
		await later();
		expect(log).toEqual(["open list-navigation", "opened", "Open", "close item-press", "closed"]);
		expect(desktop.focused).toBe("trigger");
	});

	it("press an item once while a key is held", async () => {
		const { log, desktop } = await drawDesktop({ parts: { item: { closeOnClick: false } } });
		await desktop.press("Enter");
		await desktop.press("Enter");
		await desktop.press("Enter", { repeat: true });
		expect(log).toEqual(["open trigger-press", "opened", "New"]);
	});

	it.each(["Enter", " "])("press nothing with %j on an item that is off", async (key) => {
		const { log, desktop } = await drawDesktop({
			entries: [{ name: "a" }, { name: "b", disabled: true }],
		});
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("b");
		await desktop.press(key);
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it.each([
		{ orientation: "horizontal", direction: "ltr", next: "ArrowRight", back: "ArrowLeft" },
		{ orientation: "horizontal", direction: "rtl", next: "ArrowLeft", back: "ArrowRight" },
	] as const)(
		"move with $next and $back in a $orientation menu, $direction",
		async ({ orientation, direction, next, back }) => {
			const { desktop } = await drawDesktop({ orientation, direction });
			await desktop.press("Enter");
			await desktop.press(next);
			expect(highlighted()).toEqual(["Open"]);
			await desktop.press("ArrowDown");
			expect(highlighted()).toEqual(["Open"]);
			await desktop.press(back);
			expect(highlighted()).toEqual(["New"]);
		},
	);

	it("leave the arrows across a vertical menu alone", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.press("ArrowRight");
		await desktop.press("ArrowLeft");
		expect([highlighted(), isShown("popup")]).toEqual([["New"], true]);
	});

	it("bring the highlighted item to the middle of the list, once per key", async () => {
		const names = Array.from({ length: 30 }, (_, index) => `item ${index}`);
		const { desktop } = await drawDesktop({ entries: named(...names) });
		await desktop.press("ArrowDown");
		const scrolls = followScrolls();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		expect(scrolls).toEqual(["item 1 center", "item 2 center", "item 1 center"]);
	});

	it("go on from an item that the app gave the focus", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("Enter");
		await desktop.focus(byId("Rename"));
		expect(highlighted()).toEqual(["Rename"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Delete"], "Delete"]);
	});

	it("come to the app's own handler before the menu's", async () => {
		const heard: string[] = [];
		const { log, desktop } = await drawDesktop({
			popup: {
				onkeydown: ({ key }) => void heard.push(`popup ${key} on ${highlighted().join()}`),
			},
			parts: {
				item: {
					onkeydown(event) {
						heard.push(`item ${event.key} on ${highlighted().join()}`);
						if (event.key === " ") {
							event.preventSohedraHandler();
						}
					},
				},
			},
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(heard).toEqual(["item ArrowDown on New", "popup ArrowDown on New"]);
		await desktop.press(" ");
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open list-navigation", "opened"]);
	});

	it("leave the highlight where it is once the app's handler on the popup stops them", async () => {
		const { desktop } = await drawDesktop({
			popup: { onkeydown: (event) => event.preventSohedraHandler() },
		});
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["New"]);
	});

	it("do nothing in a menu without items, which keeps the focus", async () => {
		const { log, desktop } = await drawDesktop({ entries: [] });
		await desktop.press("Enter");
		await later();
		for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "Enter", "a"]) {
			await desktop.press(key);
		}
		expect(desktop.focused).toBe("popup");
		expect(log).toEqual(["open trigger-press", "opened"]);
	});
});

describe("Menu's keys once its items changed", () => {
	it("go on after the app took items out just after the opening", async () => {
		const { desktop, rerender } = await drawDesktop({ entries: named("a", "b", "c", "d") });
		await desktop.press("ArrowDown");
		await rerender({ entries: named("a", "d") });
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
	});

	it("go on in the popup once the app took the item in use away", async () => {
		const { desktop, rerender } = await drawDesktop({ entries: named("a", "b", "c", "d") });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("b");
		await rerender({ entries: named("a", "c", "d") });
		await later();
		expect(desktop.focused).toBe("popup");
		await desktop.press("End");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
	});

	it.each([
		{ change: "an item came above it", names: ["new", "a", "b", "c"] },
		{ change: "it went first", names: ["b", "a", "c"] },
		{ change: "it went last", names: ["a", "c", "b"] },
		{ change: "others came and went around it", names: ["d", "b", "e", "a"] },
	])("stay on an item, and Enter picks it, once $change", async ({ names }) => {
		const { desktop, rerender, log } = await drawDesktop({ entries: named("a", "b", "c") });
		await desktop.press("Enter");
		await later();
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("b");
		await rerender({ entries: named(...names) });
		await layOutItems();
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["b"], "b"]);
		log.length = 0;
		await desktop.press("Enter");
		expect(log[0]).toBe("b");
	});

	it("end on the item of the last one, however quickly they come", async () => {
		const { desktop } = await drawDesktop({ entries: named("a", "b", "c", "d") });
		await desktop.press("Enter");
		await later();
		/** Presses `keys` before Lynx has told of the focus that the first one moved. */
		const quickly = async (item: string, ...keys: string[]) => {
			const sent = keys.map((key, index) =>
				fireEvent(byId(item), "keydown", { key, timestamp: Date.now() + index }),
			);
			await Promise.all(sent);
			await focusMoved();
		};
		await quickly("a", "ArrowDown", "ArrowDown", "ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["d"], "d"]);
		await quickly("d", "ArrowUp", "ArrowUp", "ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["c"], "c"]);
	});

	it("follow the order that the app gave the items while it is open", async () => {
		const { desktop, rerender } = await drawDesktop({ entries: named("a", "b", "c") });
		await desktop.press("ArrowDown");
		await rerender({ entries: named("c", "a", "b") });
		await layOutItems();
		const seen: unknown[] = [];
		for (const key of ["End", "ArrowUp", "ArrowUp", "ArrowUp"]) {
			await desktop.press(key);
			seen.push(desktop.focused);
		}
		expect(seen).toEqual(["b", "a", "c", "b"]);
	});

	it("reach the items that come after a key opened the menu, the first one highlighted", async () => {
		const { desktop, rerender } = await drawDesktop({ entries: [] });
		await desktop.press("Enter");
		await later();
		await rerender({ entries: named("a", "b") });
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["a"], "a"]);
	});
});

describe("Menu on a phone", () => {
	it("gives its views no focus of a desktop's, and highlights nothing", async () => {
		await drawPhone({ defaultOpen: true });
		for (const id of ["trigger", "popup", "New"]) {
			expect(byId(id).attribute("focusable")).toBeUndefined();
		}
		await tapOutside();
		await tap("trigger");
		expect(highlighted()).toEqual([]);
	});
});

describe("onItemHighlighted", () => {
	/** What it told: the item's label and the reason. */
	function followHighlights() {
		const told: unknown[][] = [];
		return {
			told,
			onItemHighlighted: (
				_item: unknown,
				details: { reason: string; label?: string | undefined },
			) => void told.push([details.label, details.reason]),
		};
	}

	it("tells of each item that a key goes to, and of none as the menu closes", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ onItemHighlighted });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press("Escape");
		await later();
		expect(told).toEqual([
			["New", "none"],
			["Open", "keyboard"],
			[undefined, "none"],
		]);
	});

	it("tells of the items alone as the keys go over a submenu's trigger", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ entries: FILE_AND_MORE, onItemHighlighted });
		await desktop.press("Enter");
		told.length = 0;
		for (const key of ["ArrowDown", "ArrowDown", "ArrowDown"]) {
			await desktop.press(key);
		}
		expect(told).toEqual([
			["Recent", "keyboard"],
			["Share", "keyboard"],
			["Delete", "keyboard"],
		]);
	});

	it("tells of an item that typing found, with its `label`", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({
			entries: [{ name: "a" }, { name: "b", label: "Print" }],
			onItemHighlighted,
		});
		await desktop.press("Enter");
		told.length = 0;
		await desktop.type("p");
		expect(told).toEqual([["Print", "keyboard"]]);
	});

	it("tells no key's reason for an item that the app puts in the highlighted one's place", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop, rerender } = await drawDesktop({
			entries: named("a", "b"),
			loopFocus: false,
			onItemHighlighted,
		});
		for (const key of ["Enter", "ArrowDown", "ArrowDown"]) {
			await desktop.press(key);
		}
		told.length = 0;
		await rerender({ entries: named("a", "c") });
		await later();
		expect(told).toEqual([["c", "none"]]);
	});

	it("gives the item's element", async () => {
		const asked: unknown[] = [];
		const { desktop } = await drawDesktop({
			onItemHighlighted: (item) => void item?.invoke("boundingClientRect"),
		});
		hostApp.answer("boundingClientRect", (_params, element) => {
			asked.push(element.attribute("data-testid"));
			return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
		});
		await desktop.press("Enter");
		asked.length = 0;
		await desktop.press("ArrowDown");
		expect(asked).toEqual(["Open"]);
	});

	it("is called through its newest version", async () => {
		const first = vi.fn();
		const second = vi.fn();
		const { desktop, rerender } = await drawDesktop({ onItemHighlighted: first });
		await desktop.press("Enter");
		first.mockClear();
		await rerender({ onItemHighlighted: second });
		await desktop.press("ArrowDown");
		expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 1]);
	});
});
