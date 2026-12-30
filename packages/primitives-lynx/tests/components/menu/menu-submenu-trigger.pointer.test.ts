import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	highlighted,
	type MenuPageProps,
	popups,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

/** The menu on a desktop with the submenu "Recent" that a click opened, the mouse still on its trigger. */
async function clickRecent(props: MenuPageProps = {}) {
	const page = await drawDesktop({ entries: FILE_AND_MORE, ...props });
	await page.desktop.click(byId("trigger"));
	await later();
	await page.desktop.click(byId("Recent"));
	await later();
	expect(popups()).toEqual(["popup", "Recent popup"]);
	page.log.length = 0;
	return page;
}

describe("A click on a submenu's trigger", () => {
	it("opens it once and leaves the focus on the trigger, with nothing in it highlighted", async () => {
		const { log, desktop } = await drawDesktop({ entries: FILE_AND_MORE });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Recent"));
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["Recent"], "Recent"]);
		expect(classesOf("Recent")).toContain("ui-popup-open");
		expect(log.slice(2)).toEqual(["Recent open trigger-press"]);
	});

	it("closes it with the next one", async () => {
		const { log, desktop } = await clickRecent();
		await desktop.click(byId("Recent"));
		await later();
		expect([popups(), log]).toEqual([["popup"], ["Recent close trigger-press"]]);
	});

	it("opens nothing as the mouse only rests on it", async () => {
		const { desktop } = await drawDesktop({ entries: FILE_AND_MORE, defaultOpen: true });
		await desktop.hover(byId("Recent"));
		await later(1000);
		expect([highlighted(), popups()]).toEqual([["Recent"], ["popup"]]);
	});
});

describe("The mouse beside an open submenu", () => {
	it("crosses other items on its way into the submenu, which stays open", async () => {
		const { log, desktop } = await clickRecent();
		await desktop.hover(byId("Share"));
		await later(100);
		await desktop.hover(byId("Delete"));
		await later(299);
		expect(highlighted()).toEqual([]);
		await desktop.hover(byId("report"));
		await later(1000);
		expect(popups()).toEqual(["popup", "Recent popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["report"], "report"]);
		expect(log).toEqual([]);
		await desktop.press("ArrowUp");
		expect(desktop.focused).toBe("Older");
	});

	it("comes into the submenu beside its items, which stays open too", async () => {
		const { desktop } = await clickRecent();
		await desktop.hover(byId("New"));
		await later(100);
		await desktop.hover(byId("Recent popup"));
		await later(1000);
		expect(popups()).toEqual(["popup", "Recent popup"]);
		expect(highlighted()).toEqual([]);
	});

	it("goes back to the trigger, which keeps the submenu open", async () => {
		const { desktop } = await clickRecent();
		await desktop.hover(byId("New"));
		await later(100);
		await desktop.hover(byId("Recent"));
		expect(highlighted()).toEqual(["Recent"]);
		await later(1000);
		expect([popups(), highlighted()]).toEqual([["popup", "Recent popup"], ["Recent"]]);
	});

	it("closes the submenu once it stays on another item, which keeps the focus", async () => {
		const { log, desktop } = await clickRecent();
		await desktop.hover(byId("notes"));
		await desktop.hover(byId("New"));
		await later(200);
		// It moves on the item.
		await desktop.hover(byId("New"));
		await later(99);
		expect(popups()).toEqual(["popup", "Recent popup"]);
		await later(1);
		await later(50);
		expect(popups()).toEqual(["popup"]);
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["New"], "New"]);
		expect(log).toEqual(["Recent close sibling-open"]);
	});

	it("leaves the submenu open as it goes out of all menus, and Enter presses nothing", async () => {
		const { log, desktop } = await clickRecent();
		await desktop.hover(byId("notes"));
		expect([highlighted(), desktop.focused]).toEqual([["notes"], "notes"]);
		await desktop.hover(null);
		await later(1000);
		expect([popups(), highlighted()]).toEqual([["popup", "Recent popup"], []]);
		expect(desktop.focused).toBe("Recent popup");
		await desktop.press("Enter");
		expect(log).toEqual([]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Recent"]);
	});

	it("goes through a second submenu, and both stay open for it", async () => {
		const { desktop } = await clickRecent();
		await desktop.click(byId("Older"));
		await later();
		await desktop.hover(byId("Share"));
		await later(100);
		await desktop.hover(byId("report"));
		await later(100);
		await desktop.hover(byId("todo"));
		await later(1000);
		expect(popups()).toEqual(["popup", "Recent popup", "Older popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["todo"], "todo"]);
	});

	it("closes both once it stays on an item of the first menu", async () => {
		const { desktop } = await clickRecent();
		await desktop.click(byId("Older"));
		await later();
		await desktop.hover(byId("todo"));
		await desktop.hover(byId("Delete"));
		await later(1000);
		expect(popups()).toEqual(["popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["Delete"], "Delete"]);
	});

	it("presses an item in the submenu, which closes all of it", async () => {
		const { log, desktop } = await clickRecent();
		await desktop.click(byId("report"));
		await later();
		expect(popups()).toEqual([]);
		expect(log[0]).toBe("report");
		expect(desktop.focused).toBe("trigger");
	});

	it("opens the submenu beside it with a click, which closes the first", async () => {
		const { desktop } = await clickRecent();
		await desktop.click(byId("Share"));
		await later();
		expect(popups()).toEqual(["popup", "Share popup"]);
		await later(1000);
		expect(popups()).toEqual(["popup", "Share popup"]);
	});

	it("closes the submenu at once as it presses another item, which stays open for the keys", async () => {
		const { log, desktop } = await clickRecent({ parts: { item: { closeOnClick: false } } });
		await desktop.hover(byId("notes"));
		await desktop.click(byId("New"));
		expect(log).toEqual(["Recent close sibling-open", "New"]);
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["New"], "New"]);
		await desktop.press("ArrowDown");
		await later(1000);
		expect(desktop.focused).toBe("Recent");
	});

	it("leaves the highlight to the keys once a key closed the submenu", async () => {
		const { desktop } = await clickRecent();
		await desktop.hover(byId("New"));
		await later(50);
		await desktop.press("Escape");
		await desktop.hover(byId("New"));
		expect(highlighted()).toEqual(["New"]);
		await desktop.press("ArrowDown");
		await later(1000);
		expect(highlighted()).toEqual(["Recent"]);
	});

	it("closes a submenu again that a key opened while it rested on another item", async () => {
		const { desktop } = await clickRecent();
		for (let i = 0; i < 2; i++) {
			await desktop.hover(byId("New"));
			await later(300);
			await later();
			expect([popups(), desktop.focused]).toEqual([["popup"], "New"]);
			await desktop.press("ArrowDown");
			await desktop.press("ArrowRight");
			await later();
			expect(popups()).toEqual(["popup", "Recent popup"]);
		}
	});

	it("closes the submenu though the app takes the item it left away", async () => {
		const { desktop, rerender } = await clickRecent();
		await desktop.hover(byId("New"));
		await desktop.hover(byId("Delete"));
		await rerender({ entries: FILE_AND_MORE.filter(({ name }) => name !== "New") });
		await later(300);
		await later();
		expect([popups(), highlighted()]).toEqual([["popup"], ["Delete"]]);
	});

	it("closes no submenu that opened again since", async () => {
		const { desktop } = await clickRecent();
		await desktop.hover(byId("New"));
		await later(200);
		await desktop.click(byId("Recent"));
		await later();
		await desktop.click(byId("Recent"));
		await later(1000);
		expect(popups()).toEqual(["popup", "Recent popup"]);
	});
});

describe("The mouse beside a submenu that searches", () => {
	const entries: readonly AppEntry[] = [
		{ name: "New" },
		{
			kind: "submenu",
			name: "Recent",
			provider: {},
			entries: [{ name: "notes" }, { name: "report" }],
		},
		{ name: "Delete" },
	];

	it("leaves the focus in its search field as it moves on the trigger", async () => {
		const { desktop } = await clickRecent({ entries });
		expect(desktop.focused).toBe("Recent input");
		await desktop.hover(byId("Recent"));
		expect(desktop.focused).toBe("Recent input");
		await desktop.type("rep");
		expect(byId("Recent input").text).toBe("rep");
	});

	it("gives the search field the focus back as it comes in over other items", async () => {
		const { desktop } = await clickRecent({ entries });
		await desktop.hover(byId("Delete"));
		await later(100);
		await desktop.hover(byId("report"));
		await later(1000);
		expect([popups(), desktop.focused]).toEqual([["popup", "Recent popup"], "Recent input"]);
		expect(highlighted()).toEqual(["report"]);
	});
});
