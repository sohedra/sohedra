import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { typeIn } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	highlighted,
	type MenuPageProps,
	popups,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuBound from "./fixtures/menu-bound.svelte";
import type { AppEntry, AppSubmenu } from "./fixtures/menu-entries.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

/** The file menu's entries, with `changes` on its submenu "Recent". */
const recentWith = (changes: Partial<AppSubmenu>): AppEntry[] =>
	FILE_AND_MORE.map((entry) =>
		entry.name === "Recent" ? ({ ...entry, ...changes } as AppEntry) : entry,
	);
const isOpen = (id: string) => classesOf(id).includes("ui-popup-open");

/** The open menu with submenus on a desktop, its first item highlighted. */
async function drawOpen(props: MenuPageProps = {}) {
	const page = await drawDesktop({ entries: FILE_AND_MORE, ...props });
	await page.desktop.press("Enter");
	await later();
	page.log.length = 0;
	return page;
}

describe("A submenu on a phone", () => {
	it("opens beside its trigger on a tap, and closes on the next", async () => {
		const { log } = await drawPhone({ entries: FILE_AND_MORE });
		await tap("trigger");
		await tap("Recent");
		await later();
		expect(popups()).toEqual(["popup", "Recent popup"]);
		expect(isOpen("Recent")).toBe(true);
		await tap("Recent");
		await later();
		expect(popups()).toEqual(["popup"]);
		expect(isOpen("Recent")).toBe(false);
		expect(log).toEqual([
			"open trigger-press",
			"opened",
			"Recent open trigger-press",
			"Recent close trigger-press",
		]);
	});

	it("opens inside another submenu, and all of them close with an item's tap", async () => {
		const { log } = await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await tap("Older");
		expect(popups()).toEqual(["popup", "Recent popup", "Older popup"]);
		log.length = 0;
		await tap("todo");
		await later();
		expect(popups()).toEqual([]);
		expect(log.sort()).toEqual(
			[
				"todo",
				"Older close item-press",
				"Recent close item-press",
				"close item-press",
				"closed",
			].sort(),
		);
	});

	it("closes with those in it as the one beside it opens", async () => {
		const { log } = await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await tap("Older");
		await tap("Share");
		await later();
		expect(popups()).toEqual(["popup", "Share popup"]);
		expect(log.filter((entry) => entry.startsWith("Recent close"))).toHaveLength(1);
	});

	it("closes one level for each Back", async () => {
		await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await tap("Older");
		const seen: string[][] = [];
		for (const id of ["Older popup", "Recent popup", "popup"]) {
			await goBack(id);
			await later();
			seen.push(popups());
		}
		expect(seen).toEqual([["popup", "Recent popup"], ["popup"], []]);
	});

	it("closes with the whole menu on a tap outside", async () => {
		await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await tap("Older");
		await tapOutside();
		await later();
		expect(popups()).toEqual([]);
	});

	it("stays open for a tap in it beside the items, and closes for one in the menu around it", async () => {
		await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await tap("Recent popup");
		await later();
		expect(popups()).toEqual(["popup", "Recent popup"]);
		await tap("popup");
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("leads the screen reader into it, and back to its trigger", async () => {
		const { phone } = await drawPhone({
			entries: recentWith({ popup: { "accessibility-label": "Recent files" } }),
		});
		await tap("trigger");
		await later();
		phone.moves.length = 0;
		await tap("Recent");
		await later();
		expect(phone.moves).toEqual(["reader:text"]);
		phone.moves.length = 0;
		await goBack("Recent popup");
		await later();
		expect(phone.moves).toEqual(["reader:Recent"]);
	});

	it.each([
		{ what: "its trigger", props: { entries: recentWith({ disabled: true }) } },
		{ what: "the submenu", props: { entries: recentWith({ root: { disabled: true } }) } },
	])("stays closed while $what is off", async ({ props }) => {
		const { log } = await drawPhone({ defaultOpen: true, ...props });
		await tap("Recent");
		await later();
		expect([popups(), log]).toEqual([["popup"], ["opened"]]);
		expect(classesOf("Recent")).toContain("ui-disabled");
		expect(byId("Recent").attribute("accessibility-traits")).toBe("button,disabled");
	});

	it("stays closed when the app refuses the opening", async () => {
		await drawPhone({
			defaultOpen: true,
			entries: recentWith({ root: { onOpenChange: (_open, details) => details.cancel() } }),
		});
		await tap("Recent");
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("opens and closes with the app's `open`", async () => {
		const { rerender } = await drawPhone({
			defaultOpen: true,
			entries: recentWith({ root: { open: false } }),
		});
		await rerender({ entries: recentWith({ root: { open: true } }) });
		expect(popups()).toEqual(["popup", "Recent popup"]);
		await rerender({ entries: recentWith({ root: { open: false } }) });
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("writes the app's bound `open`, and the text of its search field", async () => {
		await render(MenuBound);
		const invite = () => byId("invite").text;
		await tap("trigger");
		await tap("Invite");
		expect(invite()).toBe('invites ""');
		await typeIn(byId("Invite input"), "Ada");
		expect(invite()).toBe('invites "Ada"');
		await goBack("Invite popup");
		await later();
		expect(invite()).toBe("invites nobody");
	});

	it("is open with the menu around it from the start with `defaultOpen`", async () => {
		await drawPhone({ entries: recentWith({ root: { defaultOpen: true } }) });
		expect(popups()).toEqual([]);
		await tap("trigger");
		expect(popups()).toEqual(["popup", "Recent popup"]);
	});

	it("closes as the app closes the menu around it", async () => {
		const { log, api } = await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		log.length = 0;
		api.root.close();
		await later();
		expect(popups()).toEqual([]);
		expect(log).toEqual(["close imperative-action", "Recent close imperative-action", "closed"]);
	});

	it("goes with its trigger once the app takes that away", async () => {
		const { rerender } = await drawPhone({ defaultOpen: true, entries: FILE_AND_MORE });
		await tap("Recent");
		await rerender({ entries: [{ name: "New" }] });
		await later();
		expect(popups()).toEqual(["popup"]);
		await tapOutside();
		expect(popups()).toEqual([]);
	});
});

describe("A submenu's keys", () => {
	it.each([
		{ key: "ArrowRight", reason: "list-navigation" },
		{ key: "Enter", reason: "trigger-press" },
		{ key: " ", reason: "trigger-press" },
	])("open it with $key on its trigger, on its first item", async ({ key, reason }) => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		expect(popups()).toEqual(["popup"]);
		await desktop.press(key);
		await later();
		expect(popups()).toEqual(["popup", "Recent popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["notes"], "notes"]);
		expect(log).toEqual([`Recent open ${reason}`]);
	});

	it.each([
		{ key: "ArrowLeft", reason: "list-navigation" },
		{ key: "Escape", reason: "escape-key" },
	])("close it alone with $key, back to its trigger", async ({ key, reason }) => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("ArrowDown");
		log.length = 0;
		await desktop.press(key);
		await later();
		expect(popups()).toEqual(["popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["Recent"], "Recent"]);
		expect(log).toEqual([`Recent close ${reason}`]);
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("Share");
	});

	it("open and close it the other way round from right to left", async () => {
		const { desktop } = await drawOpen({ direction: "rtl" });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		expect(popups()).toEqual(["popup"]);
		await desktop.press("ArrowLeft");
		await later();
		expect(desktop.focused).toBe("notes");
		await desktop.press("ArrowRight");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Recent"]);
	});

	it("go through three levels, one level for each key", async () => {
		const { desktop } = await drawOpen();
		const seen: unknown[] = [];
		const keys = ["ArrowDown", "ArrowRight", "ArrowDown", "ArrowRight", "ArrowLeft", "ArrowLeft"];
		for (const key of keys) {
			await desktop.press(key);
			await later();
			seen.push([popups().length, desktop.focused]);
		}
		expect(seen).toEqual([
			[1, "Recent"],
			[2, "notes"],
			[2, "Older"],
			[3, "plan"],
			[2, "Older"],
			[1, "Recent"],
		]);
	});

	it("press an item in it, which closes the whole menu and gives its trigger the focus", async () => {
		const { log, desktop } = await drawOpen();
		for (const key of ["ArrowDown", "ArrowRight", "ArrowDown", "ArrowRight"]) {
			await desktop.press(key);
			await later();
		}
		log.length = 0;
		await desktop.press("Enter");
		await later();
		expect(log[0]).toBe("plan");
		expect(popups()).toEqual([]);
		expect(desktop.focused).toBe("trigger");
	});

	it.each([
		{ closeParentOnEsc: true, left: [] },
		{ closeParentOnEsc: false, left: ["popup"] },
	])(
		"leave $left.length menus open after Escape, `closeParentOnEsc` $closeParentOnEsc",
		async ({ closeParentOnEsc, left }) => {
			const { log, desktop } = await drawOpen({
				entries: recentWith({ root: { closeParentOnEsc } }),
			});
			await desktop.press("ArrowDown");
			await desktop.press("ArrowRight");
			await later();
			log.length = 0;
			await desktop.press("Escape");
			await later();
			expect(popups()).toEqual(left);
			expect(log.filter((entry) => entry === "Recent close escape-key")).toHaveLength(1);
		},
	);

	it("ask the menu around it to close once with Escape and `closeParentOnEsc`, which may refuse", async () => {
		const { log, desktop } = await drawOpen({
			entries: recentWith({ root: { closeParentOnEsc: true } }),
			onOpenChange(open, details) {
				if (!open) {
					details.cancel();
				}
			},
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		log.length = 0;
		await desktop.press("Escape");
		await later();
		expect(log.toSorted()).toEqual(["Recent close escape-key", "close escape-key"]);
	});

	it("close it alone with Shift+Tab", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		log.length = 0;
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Recent"]);
		expect(log).toEqual(["Recent close focus-out"]);
	});

	it("go around in it, without going to the menu around it", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("ArrowUp");
		expect([highlighted(), desktop.focused]).toEqual([["report"], "report"]);
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("notes");
		await desktop.press("End");
		expect(desktop.focused).toBe("report");
	});

	it("open nothing from a trigger that is off, and go past it", async () => {
		const { log, desktop } = await drawOpen({ entries: recentWith({ disabled: true }) });
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("Recent");
		for (const key of ["ArrowRight", "Enter", " "]) {
			await desktop.press(key);
		}
		await later();
		expect([popups(), log]).toEqual([["popup"], []]);
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("Share");
	});

	it("open nothing once the app's handler on the trigger stops them", async () => {
		const { desktop } = await drawOpen({
			parts: { submenuTrigger: { onkeydown: (event) => event.preventSohedraHandler() } },
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await desktop.press("Enter");
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("find an item in it by its name, from the trigger of one that a click opened", async () => {
		const { desktop } = await drawOpen();
		await desktop.click(byId("Recent"));
		await later();
		expect(desktop.focused).toBe("Recent");
		await desktop.type("re");
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["report"], "report"]);
	});

	it("type a name with a Space before the focus has gone to the item", async () => {
		const { desktop } = await drawOpen({
			entries: [{ kind: "submenu", name: "Recent", entries: [{ name: "my notes" }] }],
		});
		await desktop.click(byId("Recent"));
		await later();
		for (const key of ["m", "y", " ", "n"]) {
			await fireEvent(byId("Recent"), "keydown", { key });
		}
		await later();
		expect([popups(), highlighted()]).toEqual([["popup", "Recent popup"], ["my notes"]]);
	});

	it("highlight nothing in it once its trigger has the focus again", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		await desktop.focus(byId("Recent"));
		expect([popups(), highlighted()]).toEqual([["popup", "Recent popup"], ["Recent"]]);
	});

	it("go into one that a click opened with the arrow, and leave it with the other", async () => {
		const { desktop } = await drawOpen();
		await desktop.click(byId("Recent"));
		await later();
		await desktop.press("ArrowRight");
		expect([highlighted(), desktop.focused]).toEqual([["notes"], "notes"]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Recent"]);
	});

	it("open one of a horizontal menu downwards, and step on from it with the arrows", async () => {
		const { desktop } = await drawDesktop({ entries: FILE_AND_MORE, orientation: "horizontal" });
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("Recent");
		await desktop.press("ArrowDown");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "Recent popup"], "notes"]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["New"], "New"]);
	});

	it("scroll to the item they step on to, also after clicks", async () => {
		const { desktop } = await drawDesktop({ entries: FILE_AND_MORE, orientation: "horizontal" });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Recent"));
		await later();
		await desktop.press("ArrowDown");
		const scrolledTo: unknown[] = [];
		hostApp.answer("scrollIntoView", (_params, element) => {
			scrolledTo.push(element.attribute("data-testid"));
		});
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused, scrolledTo]).toEqual([["popup"], "New", ["New"]]);
	});
});
