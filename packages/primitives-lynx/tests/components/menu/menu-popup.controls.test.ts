import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, highlighted, isShown } from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuWithControls from "./fixtures/menu-with-controls.svelte";

holdTimers();

/** The open menu on a desktop, with the focus on one of the controls in its popup. */
async function drawOn(control: string, props: { filterable?: boolean } = {}) {
	const log: string[] = [];
	await render(MenuWithControls, { systemInfo: { platform: "macOS" }, props: { log, ...props } });
	const desktop = startDesktop();
	await later();
	await desktop.focus(byId(control));
	return { log, desktop };
}

describe("A key that a control in a menu's popup uses", () => {
	it.each([
		{ control: "columns", key: "ArrowDown", told: ["columns 4"], focused: "columns" },
		{ control: "zoom", key: "ArrowDown", told: ["zoom 4"], focused: "zoom" },
		{ control: "zoom", key: "Home", told: ["zoom 0"], focused: "zoom" },
		{ control: "left", key: "ArrowDown", told: ["side right"], focused: "right" },
		{ control: "grid", key: "End", told: [], focused: "rows" },
	])("goes no further: $key on $control", async ({ control, key, told, focused }) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press(key);
		expect(log).toEqual(told);
		expect([desktop.focused, highlighted()]).toEqual([focused, []]);
	});

	it.each([
		{ control: "columns", key: "7" },
		{ control: "columns", key: "a" },
		{ control: "title", key: "a" },
		{ control: "title", key: " " },
		{ control: "title", key: "Home" },
		{ control: "title", key: "ArrowRight" },
	])("goes no further: $key typed in $control", async ({ control, key }) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press(key);
		await later();
		expect([desktop.focused, highlighted(), log]).toEqual([control, [], []]);
	});

	it("goes no further: a digit typed in a code", async () => {
		const { desktop } = await drawOn("title");
		const field = byId("code").children.find(({ tag }) => tag === "input")!;
		await desktop.focus(field);
		await desktop.press("7");
		await later();
		expect([desktop.focused, highlighted()]).toEqual(["input", []]);
	});

	it("goes no further: a letter that chooses in a closed select", async () => {
		const { log, desktop } = await drawOn("sort");
		// A closed select mounts its items a moment after it has the focus.
		await later();
		await desktop.press("l");
		await later();
		expect([log, desktop.focused, highlighted()]).toEqual([["sort latest"], "sort", []]);
	});

	it("goes no further: a letter typed in a combobox, which it opens", async () => {
		const { log, desktop } = await drawOn("unit");
		await desktop.type("a");
		await later();
		expect(desktop.focused).toBe("unit");
		expect(log).toEqual(["unit open input-change"]);
	});

	it.each([
		{ control: "sort", told: "sort open list-navigation", focused: "Name" },
		{ control: "more", told: "more open list-navigation", focused: "Copy" },
		{ control: "unit", told: "unit open list-navigation", focused: "unit" },
	])("opens the popup of $control and leaves it open", async ({ control, told, focused }) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press("ArrowDown");
		await later();
		expect([log, desktop.focused]).toEqual([[told], focused]);
	});

	it.each(["Enter", " "])("presses a button with %j, and no item", async (key) => {
		const { log, desktop } = await drawOn("reset");
		await desktop.press(key);
		expect([log, isShown("popup")]).toEqual([["reset"], true]);
	});
});

describe("A text field in a menu's item", () => {
	it.each(["Enter", " ", "a"])("has %j for itself, which presses nothing", async (key) => {
		const { log, desktop } = await drawOn("days");
		await desktop.press(key);
		await later();
		expect([log, desktop.focused, highlighted()]).toEqual([[], "days", []]);
	});
});

describe("Another control in a menu's popup", () => {
	it.each([
		{ key: "ArrowDown", name: "Apply" },
		{ key: "ArrowUp", name: "7 days" },
	])("leads to the items with $key, to $name", async ({ key, name }) => {
		const { desktop } = await drawOn("reset");
		await desktop.press(key);
		expect([highlighted(), desktop.focused]).toEqual([[name], name]);
	});

	it("hears a click once, which leaves the menu open", async () => {
		const { log, desktop } = await drawOn("reset");
		await desktop.click(byId("reset"));
		await later();
		expect([log, isShown("popup")]).toEqual([["reset"], true]);
	});

	it("keeps the focus as the mouse leaves the items for it", async () => {
		const { desktop } = await drawOn("reset");
		await desktop.hover(byId("Apply"));
		await desktop.focus(byId("reset"));
		await desktop.hover(byId("reset"));
		await later();
		expect([highlighted(), desktop.focused]).toEqual([[], "reset"]);
	});
});

describe("Another control in the popup of a menu that searches", () => {
	it.each([
		{ key: "ArrowDown", name: "Apply" },
		{ key: "ArrowUp", name: "7 days" },
	])("leads to the items with $key, to $name, from the field", async ({ key, name }) => {
		const { log, desktop } = await drawOn("reset", { filterable: true });
		await desktop.press(key);
		expect([highlighted(), desktop.focused]).toEqual([[name], "query"]);
		expect(log).toEqual([]);
	});

	it("gives the field a letter and Home", async () => {
		const { log, desktop } = await drawOn("reset", { filterable: true });
		await desktop.press("l");
		await later();
		expect([log, desktop.focused]).toEqual([["query l"], "query"]);
		await desktop.focus(byId("reset"));
		await desktop.press("Home");
		expect(desktop.focused).toBe("query");
	});

	it.each(["reset", "columns", "title"])("stays open for Shift+Tab on %s", async (control) => {
		const { log, desktop } = await drawOn(control, { filterable: true });
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect([log, isShown("popup")]).toEqual([[], true]);
	});

	it.each([
		{ control: "reset", key: "Enter", told: ["reset"], focused: "reset" },
		{ control: "columns", key: "ArrowDown", told: ["columns 4"], focused: "columns" },
		{ control: "columns", key: "7", told: [], focused: "columns" },
		{ control: "title", key: "l", told: [], focused: "title" },
		{ control: "title", key: "ArrowLeft", told: [], focused: "title" },
		{ control: "title", key: "End", told: [], focused: "title" },
		{ control: "own", key: "l", told: [], focused: "own" },
		{ control: "own", key: "ArrowDown", told: [], focused: "own" },
	])("keeps $key on $control for itself", async ({ control, key, told, focused }) => {
		const { log, desktop } = await drawOn(control, { filterable: true });
		await desktop.press(key);
		await later();
		expect([log, desktop.focused, highlighted()]).toEqual([told, focused, []]);
	});

	it.each(["sort", "more"])("leaves the keys to the open popup of %s", async (control) => {
		const { desktop } = await drawOn(control, { filterable: true });
		await desktop.press("Enter");
		await later();
		const inPopup = desktop.focused;
		expect(inPopup).not.toBe(control);
		await desktop.press("ArrowRight");
		await desktop.press("Home");
		await later();
		expect(desktop.focused).toBe(inPopup);
	});
});

describe("Typing on the trigger of an open popup in a menu's popup", () => {
	it.each(["sort", "more"])("looks for no item of the menu around the popup of %s", async (id) => {
		const { desktop } = await drawOn(id);
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId(id));
		await desktop.press("a");
		expect([highlighted(), desktop.focused]).toEqual([[], id]);
	});
});

describe("Escape on the trigger of a popup in a menu's popup", () => {
	it.each(["sort", "more"])("closes the popup of %s, then the menu", async (control) => {
		const { log, desktop } = await drawOn(control);
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId(control));
		log.length = 0;
		await desktop.press("Escape");
		await later();
		expect(log).toEqual([`${control} close escape-key`]);
		expect([isShown("popup"), desktop.focused]).toEqual([true, control]);
		await desktop.press("Escape");
		expect(log).toEqual([`${control} close escape-key`, "view close escape-key"]);
	});
});
