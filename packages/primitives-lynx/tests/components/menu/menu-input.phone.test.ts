import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { startPhone, typeIn } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawPhone,
	goBack,
	highlighted,
	isShown,
	items,
	type MenuPageProps,
	popups,
	tap,
	tapOutside,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";
import MenuWithControls from "./fixtures/menu-with-controls.svelte";

holdTimers();

const EDIT: readonly AppEntry[] = [
	{ name: "Copy" },
	{ name: "Crop" },
	{ name: "Paste" },
	{ kind: "setting", name: "Wrap" },
];
const ALL = EDIT.map(({ name }) => name);

/** The open menu with a search field on a phone. */
async function drawOpen(props: MenuPageProps = {}, platform: "Android" | "iOS" = "Android") {
	const page = await drawPhone({ entries: EDIT, provider: {}, ...props }, platform);
	await tap("trigger");
	await later();
	page.log.length = 0;
	return page;
}
const search = (text: string) => typeIn(byId("input"), text);

describe("Menu.Input on a phone", () => {
	it("lists the items whose name holds what is typed, in any case", async () => {
		const { log } = await drawOpen();
		expect(items()).toEqual(ALL);
		await search("R");
		expect(items()).toEqual(["Crop", "Wrap"]);
		await search("o");
		expect(items()).toEqual(["Crop"]);
		expect(log).toEqual(['query "R" input-change', 'query "Ro" input-change']);
	});

	it("presses a listed item on a tap, and forgets the text once closed", async () => {
		const { log } = await drawOpen();
		await search("cr");
		await tap("Crop");
		await later();
		expect(log.slice(2)).toEqual(["Crop", "close item-press", "closed", 'query "" popup-close']);
		await tap("trigger");
		expect([byId("input").text, items()]).toEqual(["", ALL]);
	});

	it("opens no keyboard by itself, and one that is open stays for a tap on an item", async () => {
		const { phone } = await drawOpen();
		expect(phone.keyboard).toBeNull();
		await phone.tap(byId("input"));
		expect(phone.keyboard).toBe("input");
		await phone.tap(byId("Wrap"));
		expect([phone.keyboard, isShown("popup")]).toEqual(["input", true]);
	});

	it.each(["Android", "iOS"] as const)(
		"leaves the keyboard to another text field in the popup that is tapped, on %s",
		async (platform) => {
			await render(MenuWithControls, { systemInfo: { platform }, props: { filterable: true } });
			const phone = startPhone();
			await later();
			for (const id of ["title", "columns", "unit", "query"]) {
				await phone.tap(byId(id));
				expect(phone.keyboard).toBe(id);
			}
			const code = byId("code").children.find(({ tag }) => tag === "input")!;
			await phone.tap(code);
			expect(phone.keyboard).toBe("input");
			await phone.tap(byId("popup"));
			expect(phone.keyboard).toBe("input");
		},
	);

	it("takes a screen reader into the popup as it opens", async () => {
		const { phone } = await drawOpen();
		expect(phone.moves).toEqual(["reader:text"]);
	});

	it("presses the first match with the keyboard's confirm key, with `autoHighlight`", async () => {
		const { log } = await drawOpen({ provider: { autoHighlight: true } });
		expect(highlighted()).toEqual([]);
		await search("r");
		expect(highlighted()).toEqual(["Crop"]);
		await fireEvent(byId("input"), "confirm", { value: "r" });
		expect(log).toContain("Crop");
	});

	it("presses nothing with the confirm key without a highlight", async () => {
		const { log } = await drawOpen();
		await search("r");
		await fireEvent(byId("input"), "confirm", { value: "r" });
		expect([isShown("popup"), log]).toEqual([true, ['query "r" input-change']]);
	});

	it("waits for the end of a composition on iOS, and for none on Android", async () => {
		await drawOpen({}, "iOS");
		await fireEvent(byId("input"), "input", { value: "cr", isComposing: true });
		expect(items()).toEqual(ALL);
		await fireEvent(byId("input"), "input", { value: "cr", isComposing: false });
		expect(items()).toEqual(["Crop"]);
	});

	it("filters what an Android keyboard composes", async () => {
		await drawOpen();
		await fireEvent(byId("input"), "input", { value: "cr", isComposing: true });
		expect(items()).toEqual(["Crop"]);
	});

	it("takes no text while it or the menu is off", async () => {
		const { rerender } = await drawOpen({ input: { disabled: true } });
		expect(byId("input").attribute("disabled")).toBe(true);
		await rerender({ input: {}, disabled: true });
		expect(byId("input").attribute("disabled")).toBe(true);
		await rerender({ input: {}, disabled: false });
		expect(byId("input").attribute("disabled")).toBe(false);
	});

	it("keeps its height as the list alone gives way", async () => {
		await drawOpen();
		expect(byId("input").style("flex-shrink")).toBe("0");
	});
});

describe("Menu.Clear", () => {
	it("is there only with a text, and empties it", async () => {
		const { log } = await drawOpen();
		expect(isShown("clear")).toBe(false);
		await search("wr");
		await tap("clear");
		expect([byId("input").text, items(), isShown("clear")]).toEqual(["", ALL, false]);
		expect(log.at(-1)).toBe('query "" clear-press');
	});

	it("leaves the keyboard open", async () => {
		const { phone } = await drawOpen();
		await phone.tap(byId("input"));
		await search("wr");
		await phone.tap(byId("clear"));
		expect(phone.keyboard).toBe("input");
	});

	it("does nothing while it or the menu is off", async () => {
		const { log, rerender } = await drawOpen({
			provider: { defaultValue: "wr" },
			clear: { disabled: true },
		});
		await tap("clear");
		expect(classesOf("clear")).toContain("ui-disabled");
		await rerender({ clear: {}, disabled: true });
		await tap("clear");
		expect(classesOf("clear")).toContain("ui-disabled");
		expect(log).toEqual([]);
		expect(items()).toEqual(["Wrap"]);
	});
});

describe("Menu.Empty", () => {
	it("is there only while nothing matches", async () => {
		await drawOpen();
		expect(isShown("empty")).toBe(false);
		await search("wrx");
		expect([items(), isShown("empty")]).toEqual([[], true]);
		await tap("clear");
		expect(isShown("empty")).toBe(false);
	});

	it("isn't drawn for a moment as the menu opens with items", async () => {
		const drawn = vi.fn();
		await drawOpen({ empty: { [createAttachmentKey()]: drawn } });
		expect(drawn).not.toHaveBeenCalled();
	});

	it("is there once the app takes the last match away", async () => {
		const { rerender } = await drawOpen();
		await search("cr");
		await rerender({ entries: EDIT.filter(({ name }) => name !== "Crop") });
		expect([items(), isShown("empty")]).toEqual([[], true]);
	});

	it("is there for a menu without items, and goes as one comes", async () => {
		const { rerender } = await drawOpen({ entries: [] });
		expect(isShown("empty")).toBe(true);
		await rerender({ entries: EDIT });
		expect(isShown("empty")).toBe(false);
	});
});

describe("Menu.FilterProvider", () => {
	it("starts with `defaultValue`", async () => {
		await drawOpen({ provider: { defaultValue: "pas" } });
		expect([byId("input").text, items()]).toEqual(["pas", ["Paste"]]);
	});

	it("follows the app's `value`, and scrolls the list nowhere for it", async () => {
		const { rerender } = await drawOpen({ provider: { value: "cr" } });
		expect(items()).toEqual(["Crop"]);
		const scrolls = vi.fn();
		hostApp.answer("scrollTo", scrolls);
		await rerender({ provider: { value: "wr" } });
		expect([byId("input").text, items()]).toEqual(["wr", ["Wrap"]]);
		expect(scrolls).not.toHaveBeenCalled();
	});

	it("leaves the text as it is when the app refuses a change", async () => {
		await drawOpen({
			provider: { defaultValue: "cr", onValueChange: (_query, details) => details.cancel() },
		});
		await search("x");
		expect([byId("input").text, items()]).toEqual(["cr", ["Crop"]]);
	});

	it("keeps the text over a close when the app refuses its end", async () => {
		await drawOpen({
			provider: {
				onValueChange: (_query, details) => {
					if (details.reason === "popup-close") {
						details.cancel();
					}
				},
			},
		});
		await search("cr");
		await goBack();
		await later();
		await tap("trigger");
		expect([byId("input").text, items()]).toEqual(["cr", ["Crop"]]);
	});

	it("tells `input-clear` for a text that the user empties", async () => {
		const { log } = await drawOpen({ provider: { defaultValue: "c" } });
		await fireEvent(byId("input"), "input", { value: "" });
		expect(log).toEqual(['query "" input-clear']);
	});

	it("keeps what is listed until the popup is gone", async () => {
		await drawOpen();
		await search("cr");
		startTransitions();
		await tapOutside();
		expect(items()).toEqual(["Crop"]);
		await fireEvent(byId("popup"), "transitionend");
		expect(isShown("popup")).toBe(false);
	});

	it("filters with the app's function, or not at all with null", async () => {
		const asked: string[] = [];
		const { rerender } = await drawOpen({
			provider: {
				filter: (text, query) => {
					asked.push(query);
					return text.startsWith(query);
				},
			},
		});
		await search(" C ");
		expect(items()).toEqual(["Copy", "Crop"]);
		expect(new Set(asked)).toEqual(new Set(["C"]));
		await rerender({ provider: { filter: null } });
		expect(items()).toEqual(ALL);
	});

	it("matches the `label` of an item, and never one without", async () => {
		await drawOpen({
			entries: [
				{ name: "⌫", label: "Delete" },
				{ name: "Undelete", label: null },
			],
		});
		expect(items()).toEqual(["⌫", "Undelete"]);
		await search("del");
		expect(items()).toEqual(["⌫"]);
	});

	it("hides a section or a choice that has no match, its label included", async () => {
		await drawOpen({
			entries: [
				{ kind: "section", name: "Text", entries: [{ name: "Bold" }] },
				{ kind: "choice", name: "Align", options: ["Left", "Right"] },
			],
		});
		await search("bo");
		expect([isShown("Text"), isShown("Align")]).toEqual([true, false]);
		await tap("clear");
		await search("ri");
		expect([isShown("Text"), isShown("Align"), items()]).toEqual([false, true, ["Right"]]);
	});

	it("keeps a setting ticked while it isn't listed", async () => {
		await drawOpen();
		await tap("Wrap");
		await search("cr");
		expect(items()).toEqual(["Crop"]);
		await tap("clear");
		expect(classesOf("Wrap")).toContain("ui-checked");
	});

	it("lists an item that comes while the text matches it", async () => {
		const { rerender } = await drawOpen();
		await search("cr");
		await rerender({ entries: [...EDIT, { name: "Create" }, { name: "Quit" }] });
		expect(items()).toEqual(["Crop", "Create"]);
	});

	it("starts the list from its top for what is typed", async () => {
		await drawOpen();
		const scrolls: unknown[] = [];
		hostApp.answer("scrollTo", (params) => void scrolls.push(params));
		await search("c");
		expect(scrolls).toEqual([{ index: 0, smooth: false }]);
	});

	it("leaves the popup above its trigger as what is typed makes it shorter", async () => {
		await drawPhone({ entries: EDIT, provider: {} });
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 24, top: 600, width: 160, height: 40 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 400 });
		expect(classesOf("positioner")).toContain("ui-side-top");
		await search("cr");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 100 });
		await later();
		expect(classesOf("positioner")).toContain("ui-side-top");
	});
});

describe("Submenus of a menu that searches, on a phone", () => {
	const entries: readonly AppEntry[] = [
		{ name: "Copy" },
		{ kind: "submenu", name: "Size", entries: [{ name: "Small" }, { name: "Large" }] },
		{
			kind: "submenu",
			name: "Color",
			provider: {},
			entries: [{ name: "Amber" }, { name: "Blue" }],
		},
	];

	it("are found by their name, and list all of their own items", async () => {
		await drawOpen({ entries });
		await search("si");
		expect(items()).toEqual(["Size"]);
		await tap("Size");
		expect(items()).toEqual(["Size", "Small", "Large"]);
	});

	it("search their own items with a field of their own", async () => {
		const { log } = await drawOpen({ entries });
		await tap("Color");
		await typeIn(byId("Color input"), "bl");
		expect(items()).toEqual(["Copy", "Size", "Color", "Blue"]);
		await tap("Blue");
		await later();
		expect(popups()).toEqual([]);
		expect(log).toContain("Blue");
	});

	it("lead the screen reader back to their trigger, and open no keyboard", async () => {
		const { phone } = await drawOpen({ entries });
		for (const name of ["Size", "Color"]) {
			await tap(name);
			await later();
			phone.moves.length = 0;
			await goBack(`${name} popup`);
			await later();
			expect([phone.moves, phone.keyboard]).toEqual([[`reader:${name}`], null]);
		}
	});

	it("highlight nothing once a tap beside them has closed them", async () => {
		await drawOpen({ entries });
		for (const name of ["Size", "Color"]) {
			await tap(name);
			await tap("popup");
			await later();
			expect([popups(), highlighted()]).toEqual([["popup"], []]);
		}
	});

	it("take no text while the menu around them is off", async () => {
		const { rerender } = await drawOpen({ entries });
		await tap("Color");
		expect(byId("Color input").attribute("disabled")).toBe(false);
		await rerender({ disabled: true });
		expect(byId("Color input").attribute("disabled")).toBe(true);
	});

	it("close once the text drops their trigger, which stays until they are gone", async () => {
		const { log } = await drawOpen({ entries });
		await tap("Size");
		await search("si");
		expect(popups()).toEqual(["popup", "Size popup"]);
		startTransitions();
		await search("x");
		await later();
		expect([popups(), isShown("Size")]).toEqual([["popup", "Size popup"], true]);
		await fireEvent(byId("Size popup"), "transitionend");
		expect([popups(), isShown("Size")]).toEqual([["popup"], false]);
		expect(log).toContain("Size close none");
	});
});
