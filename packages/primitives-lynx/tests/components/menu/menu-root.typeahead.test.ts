import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	checked,
	drawDesktop,
	highlighted,
	isShown,
	popups,
	type MenuPageProps,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

const named = (...names: string[]): AppEntry[] => names.map((name) => ({ name }));

/** The menu opened with a key, which highlights its first item. */
async function drawOpen(entries: readonly AppEntry[], props: MenuPageProps = {}) {
	const page = await drawDesktop({ entries, ...props });
	await page.desktop.press("Enter");
	await later();
	page.log.length = 0;
	return page;
}

describe("Typing in an open menu", () => {
	it("goes to the item that starts so, in any case, and gives it the focus", async () => {
		const { desktop } = await drawOpen(named("Copy", "Paste", "Select all"));
		await desktop.type("P");
		expect([highlighted(), desktop.focused]).toEqual([["Paste"], "Paste"]);
	});

	it("takes the letters that come together for one name", async () => {
		const { desktop } = await drawOpen(named("Bold", "Cut", "Copy", "Clear"));
		await desktop.type("cl");
		expect(highlighted()).toEqual(["Clear"]);
	});

	it("goes through the items with one letter while that is repeated", async () => {
		const { desktop } = await drawOpen(named("Bold", "Cut", "Copy", "Clear"));
		const seen: string[] = [];
		for (let i = 0; i < 4; i++) {
			await desktop.press("c");
			seen.push(...highlighted());
		}
		expect(seen).toEqual(["Cut", "Copy", "Clear", "Cut"]);
	});

	it("starts a new name after a pause", async () => {
		const { desktop } = await drawOpen(named("Bold", "Cut", "Undo"));
		await desktop.type("c");
		await later(750);
		await desktop.type("u");
		expect(highlighted()).toEqual(["Undo"]);
	});

	it("starts a new name in the menu that opens again", async () => {
		const { desktop } = await drawOpen(named("Bold", "Cut", "Undo"));
		await desktop.type("c");
		await desktop.press("Escape");
		await later();
		await desktop.press("Enter");
		await desktop.type("u");
		expect(highlighted()).toEqual(["Undo"]);
	});

	it("finds an item by its `label`, not by what it shows", async () => {
		const { desktop } = await drawOpen([
			{ name: "New" },
			{ name: "Open" },
			{ name: "⌫", label: "Delete" },
		]);
		await desktop.type("d");
		expect(highlighted()).toEqual(["⌫"]);
	});

	it("passes over an item without a `label`, whose text Lynx doesn't tell", async () => {
		const { desktop } = await drawOpen([
			{ name: "New" },
			{ name: "Open", label: null },
			{ name: "Other" },
		]);
		await desktop.type("o");
		expect(highlighted()).toEqual(["Other"]);
	});

	it("goes to an item that is off too, and to every other kind", async () => {
		const { desktop } = await drawOpen([
			{ name: "New" },
			{ name: "Delete", disabled: true },
			{ kind: "setting", name: "Wrap" },
			{ kind: "choice", name: "Sort", options: ["Size"] },
			{ kind: "submenu", name: "Recent", entries: named("notes") },
		]);
		const seen: string[] = [];
		for (const letter of ["d", "w", "s", "r"]) {
			await desktop.press(letter);
			await later(750);
			seen.push(...highlighted());
		}
		expect(seen).toEqual(["Delete", "Wrap", "Size", "Recent"]);
	});

	it("leaves the highlight where it is for a letter that no item has", async () => {
		const { desktop } = await drawOpen(named("New", "Open"));
		await desktop.type("x");
		expect(highlighted()).toEqual(["New"]);
	});

	it("goes from the popup itself after a click opened the menu", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.type("r");
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
	});

	it("goes to an item from the trigger of the open menu", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("trigger"));
		await desktop.type("r");
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
	});

	it("takes the letters for one name though the trigger gets the focus between them", async () => {
		const { desktop } = await drawOpen(named("Bold", "Cut", "Copy", "Clear"), { modal: false });
		await desktop.type("c");
		await desktop.focus(byId("trigger"));
		await desktop.type("l");
		expect(highlighted()).toEqual(["Clear"]);
	});

	it("does nothing on the trigger of a closed menu", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.type("r");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});
});

describe("A Space typed in a menu", () => {
	it("is part of a name, and presses nothing", async () => {
		const { log, desktop } = await drawOpen(named("Item 1", "Item 2"));
		await desktop.type("item 2");
		expect(highlighted()).toEqual(["Item 2"]);
		expect(log).toEqual([]);
	});

	it("is part of a name on the trigger too, before the focus has gone to the item", async () => {
		const { log } = await drawOpen(named("Bold", "My notes"), { modal: false });
		for (const key of ["m", "y", " ", "n"]) {
			await fireEvent(byId("trigger"), "keydown", { key });
		}
		await later();
		expect([highlighted(), log]).toEqual([["My notes"], []]);
	});

	it("ticks and chooses nothing within a name, but does after it", async () => {
		const { desktop } = await drawOpen([
			{ kind: "setting", name: "Word wrap" },
			{ kind: "choice", name: "Sort", options: ["By date", "By size"] },
		]);
		await desktop.type("word ");
		await later(750);
		await desktop.type("by ");
		expect(checked()).toEqual([]);
		await later(750);
		await desktop.press(" ");
		expect(checked()).toEqual(["By date"]);
	});

	it("opens no submenu within a name, but does after it", async () => {
		const { desktop } = await drawOpen(FILE_AND_MORE);
		await desktop.type("re ");
		expect(popups()).toEqual(["popup"]);
		await later(750);
		expect(highlighted()).toEqual(["Recent"]);
		await desktop.press(" ");
		expect(popups()).toEqual(["popup", "Recent popup"]);
	});

	it("opens a submenu right after a letter that only its closed items have", async () => {
		const { desktop } = await drawOpen([
			{ kind: "submenu", name: "Recent", entries: named("notes"), keepMounted: true },
		]);
		await desktop.type("n ");
		expect(popups()).toEqual(["popup", "Recent popup"]);
	});

	it("starts no name by itself: a letter right after it finds its item", async () => {
		const { desktop } = await drawOpen(named("New", "Open"), {
			parts: { item: { closeOnClick: false } },
		});
		await desktop.press(" ");
		await desktop.press("o");
		expect(highlighted()).toEqual(["Open"]);
	});
});
