import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	checked,
	classesOf,
	drawDesktop,
	drawPhone,
	goBack,
	isShown,
	type MenuPageProps,
	tap,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuBound, { type BoundMenuApi, PEOPLE } from "./fixtures/menu-bound.svelte";
import type { AppEntry } from "./fixtures/menu-entries.svelte";

holdTimers();

const SORT: readonly AppEntry[] = [
	{ kind: "choice", name: "Sort", options: ["Name", "Size", "Date"], value: "Name" },
];
const drawOpen = (props: MenuPageProps = {}) =>
	drawPhone({ defaultOpen: true, entries: SORT, ...props });

describe("Menu.RadioGroup", () => {
	it("has one choice, which a tap moves, and leaves the menu open", async () => {
		const { log } = await drawOpen();
		expect([checked(), isShown("Name check")]).toEqual([["Name"], true]);
		await tap("Size");
		await later();
		expect(checked()).toEqual(["Size"]);
		expect([isShown("Name check"), isShown("Size check")]).toEqual([false, true]);
		expect(log).toEqual(["opened", "Sort Size item-press"]);
	});

	it("keeps its choice for another tap on it", async () => {
		await drawOpen();
		await tap("Name");
		expect([checked(), isShown("popup")]).toEqual([["Name"], true]);
	});

	it("starts without a choice when it has no value", async () => {
		await drawOpen({ entries: [{ kind: "choice", name: "Sort", options: ["Name"] }] });
		expect(checked()).toEqual([]);
	});

	it.each(["Enter", " "])("chooses once with %j", async (key) => {
		const { log, desktop } = await drawDesktop({ entries: SORT });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await desktop.press(key);
		expect(checked()).toEqual(["Size"]);
		expect(log.filter((entry) => entry.startsWith("Sort"))).toEqual(["Sort Size item-press"]);
	});

	it("closes the menu too with an item's `closeOnClick`", async () => {
		const { log } = await drawOpen({ parts: { option: { closeOnClick: true } } });
		await tap("Size");
		expect(log).toEqual(["opened", "Sort Size item-press", "close item-press", "closed"]);
	});

	it("keeps its choice when the app refuses the change", async () => {
		await drawOpen({
			parts: { choice: { onValueChange: (_value, details) => details.cancel() } },
		});
		await tap("Size");
		expect(checked()).toEqual(["Name"]);
	});

	it.each([
		{ what: "the group", props: { parts: { choice: { disabled: true } } } },
		{ what: "each item", props: { parts: { option: { disabled: true } } } },
	])("takes no tap while $what is off, but the keys come to it", async ({ what, props }) => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true, entries: SORT, ...props });
		await later();
		await desktop.click(byId("Size"));
		expect(desktop.focused).toBe("Size");
		await desktop.press("Enter");
		await desktop.press(" ");
		expect([checked(), log]).toEqual([["Name"], ["opened"]]);
		expect(classesOf("Size")).toContain("ui-disabled");
		expect(classesOf("Sort").includes("ui-disabled")).toBe(what === "the group");
	});

	it("writes the app's bound value, an object too, and follows it", async () => {
		const api: BoundMenuApi = {};
		await render(MenuBound, { props: { api } });
		await tap("trigger");
		expect(classesOf("Ada")).toContain("ui-checked");
		await tap("Grace");
		expect(byId("state").text).toBe("cut off, Grace");
		await goBack();
		await later();
		await tap("trigger");
		expect(classesOf("Grace")).toContain("ui-checked");
		api.setOwner?.(PEOPLE[0]!);
		await later();
		expect([classesOf("Ada"), classesOf("Grace")]).toEqual([
			expect.arrayContaining(["ui-checked"]),
			expect.arrayContaining(["ui-unchecked"]),
		]);
	});
});

describe("Menu.RadioItemIndicator", () => {
	it("is one element with `keepMounted`, which says whether it is chosen", async () => {
		await drawOpen({ parts: { check: { keepMounted: true } } });
		const check = byId("Size check");
		expect(classesOf("Size check")).toContain("ui-unchecked");
		await tap("Size");
		await later();
		expect(byId("Size check")).toBe(check);
		expect(classesOf("Size check")).toContain("ui-checked");
	});

	it("stays until its transition out has ended", async () => {
		await drawOpen();
		startTransitions();
		await tap("Size");
		await later();
		expect(classesOf("Name check")).toContain("ui-ending-style");
		await fireEvent(byId("Name check"), "transitionend");
		expect(isShown("Name check")).toBe(false);
	});
});
