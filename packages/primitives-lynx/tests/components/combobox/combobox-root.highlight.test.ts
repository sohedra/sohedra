import { hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	confirm,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	items,
	layOutItems,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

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

describe("Combobox with `autoHighlight`", () => {
	it("highlights the first match as the user types, and not as it opens", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawPhone({ autoHighlight: true, onItemHighlighted });
		await tap("input");
		await later();
		expect(highlighted()).toEqual([]);
		await type("b");
		await type("bo");
		expect(highlighted()).toEqual(["Bologna"]);
		expect(told).toEqual([
			["Berlin", "none", 0],
			["Bologna", "none", 0],
		]);
	});

	it("highlights nothing without it, nor without a match", async () => {
		const { rerender } = await drawPhone();
		await type("b");
		expect(highlighted()).toEqual([]);
		await rerender({ autoHighlight: true });
		await type("bx");
		expect([items(), highlighted()]).toEqual([[], []]);
	});

	it("goes on from the first match with an arrow", async () => {
		const { desktop } = await drawDesktop({ autoHighlight: true });
		await desktop.type("b");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
	});

	it("takes the first item shown, once the app has put them in another order", async () => {
		const cities = ["Berlin", "Bologna"];
		const { rerender } = await drawPhone({ items: cities, autoHighlight: true });
		await type("b");
		expect(highlighted()).toEqual(["Berlin"]);
		await rerender({ items: cities.toReversed() });
		await layOutItems();
		await later();
		await confirm();
		await later();
		expect(typed()).toBe("Bologna");
	});

	it("highlights the first match that the app loads for what was typed", async () => {
		const { rerender } = await drawPhone({ autoHighlight: true, filter: null, items: [] });
		await type("b");
		expect(highlighted()).toEqual([]);
		await rerender({ items: ["Berlin", "Bologna"] });
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
	});

	it("goes back to the selected item once the text is gone, in the popup", async () => {
		const { desktop } = await drawDesktop({
			isInside: true,
			autoHighlight: true,
			defaultValue: "Bologna",
		});
		await desktop.press("Enter");
		await later();
		await type("a");
		expect(highlighted()).toEqual(["Ankara"]);
		await type("");
		await later();
		expect(highlighted()).toEqual(["Bologna"]);
	});
});

describe("onItemHighlighted", () => {
	it("tells of the selected item as it opens, and of none as it closes", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawPhone({ defaultValue: "Athens", onItemHighlighted });
		await tap("input");
		await later();
		expect(told).toEqual([["Athens", "none", 1]]);
		await tap("Berlin");
		await later();
		expect(told.at(-1)).toEqual([undefined, "none", -1]);
	});

	it("tells of each item that a key goes to, and of the input", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ onItemHighlighted });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		await desktop.press("ArrowUp");
		expect(told).toEqual([
			["Ankara", "none", 0],
			["Athens", "keyboard", 1],
			["Ankara", "keyboard", 0],
			[undefined, "keyboard", -1],
		]);
	});

	it("tells of none once typing took the highlight away", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ onItemHighlighted });
		await desktop.press("ArrowDown");
		await later();
		await desktop.type("b");
		expect(told.at(-1)).toEqual([undefined, "none", -1]);
	});
});

describe("The highlight as the list changes", () => {
	it("stays on the item a key chose while the app loads others around it", async () => {
		const { desktop, rerender } = await drawDesktop();
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Athens"]);
		await rerender({ items: ["Amsterdam", ...CITIES] });
		await layOutItems();
		await later();
		expect(highlighted()).toEqual(["Athens"]);
		await desktop.press("Enter");
		await later();
		expect(typed()).toBe("Athens");
	});

	it("goes once its item is gone from the end of the list", async () => {
		const { desktop, rerender } = await drawDesktop();
		await desktop.press("ArrowUp");
		await later();
		await rerender({ items: CITIES.slice(0, 2) });
		expect([items().length, highlighted()]).toEqual([2, []]);
		await desktop.press("Enter");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["", false]);
	});

	it("starts over with each opening", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowUp");
		await later();
		await desktop.press("Escape");
		await later();
		await desktop.click(byId("input"));
		await later();
		expect(highlighted()).toEqual([]);
	});
});

describe("A combobox's grid", () => {
	const GRID = ["A1", "A2", "A3", "B1", "B2", "B3", "C1"];
	const grid = { grid: true, hasRows: true, items: GRID };

	it("moves along a row and across rows, once an item is highlighted", async () => {
		const { desktop } = await drawDesktop(grid);
		await desktop.press("ArrowDown");
		await later();
		const path: string[] = [];
		for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowDown", "ArrowUp"]) {
			await desktop.press(key);
			path.push(...highlighted());
		}
		expect(path).toEqual(["A2", "B2", "B1", "C1", "B1"]);
		await desktop.press("Enter");
		await later();
		expect(typed()).toBe("B1");
	});

	it("moves the other way right to left", async () => {
		const { desktop } = await drawDesktop({ ...grid, direction: "rtl" });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowLeft");
		expect(highlighted()).toEqual(["A2"]);
	});

	it("leaves Left and Right to the caret without a highlight, closed and open", async () => {
		const { log, desktop } = await drawDesktop(grid);
		await desktop.press("ArrowRight");
		await desktop.press("ArrowLeft");
		expect([isShown("popup"), log]).toEqual([false, []]);
		await desktop.click(byId("input"));
		await later();
		for (const key of ["ArrowRight", "ArrowLeft"]) {
			await desktop.press(key);
			expect([key, highlighted(), desktop.focused]).toEqual([key, [], "input"]);
		}
	});

	it("takes the item tapped", async () => {
		await drawPhone(grid);
		await tap("input");
		await tap("B2");
		await later();
		expect(typed()).toBe("B2");
	});
});

describe("A combobox's list that the app draws in part", () => {
	it("goes to an item by the place that `index` gives it", async () => {
		const scrolls: unknown[] = [];
		const { desktop } = await drawDesktop({
			virtualized: true,
			defaultValue: "Berlin",
		});
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolls.push(element.attribute("data-testid"));
		});
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), scrolls.at(-1)]).toEqual([["Bologna"], "Bologna"]);
	});
});
