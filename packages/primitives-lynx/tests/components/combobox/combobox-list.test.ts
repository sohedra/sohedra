import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	drawPhone,
	highlighted,
	items,
	tap,
	type,
	typed,
	type ComboboxPageProps,
} from "../../kit/kit-combobox.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxWindow from "./fixtures/combobox-window.svelte";

holdTimers();

const ROWS = Array.from({ length: 40 }, (_, index) => `Row ${index}`);

/** A long list whose popup has its place, and the items it was scrolled to. */
async function openLong(props: ComboboxPageProps = {}) {
	const drawn = await drawPhone({ items: ROWS, ...props });
	const scrolledTo: unknown[] = [];
	hostApp.answer("scrollIntoView", (_, element) => {
		scrolledTo.push(element.attribute("data-testid"));
	});
	await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
	await tap("trigger");
	await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 300 });
	return { ...drawn, scrolledTo };
}
const layOutList = (height: number) =>
	fireEvent.layout(byId("list"), { left: 0, top: 0, width: 200, height });

describe("Combobox.List", () => {
	it("scrolls up and down, and gives way to what is beside it in a low popup", async () => {
		await openLong({ isInside: true });
		expect(byId("list").attribute("scroll-orientation")).toBe("vertical");
		expect(byId("list")).toHaveStyle({ "flex-shrink": "1", opacity: "1" });
		for (const part of ["input", "status", "empty"]) {
			expect(byId(part).style("flex-shrink")).toBe("0");
		}
	});

	it("is hidden until it has jumped to the selected item", async () => {
		const { scrolledTo } = await openLong({ defaultValue: "Row 30" });
		expect(byId("list")).toHaveStyle({ opacity: "0" });
		await layOutList(300);
		await later(0);
		expect(new Set(scrolledTo)).toEqual(new Set(["Row 30"]));
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("starts from the top as something is typed, and stays there", async () => {
		const { scrolledTo } = await openLong({ defaultValue: "Row 30", autoHighlight: true });
		await layOutList(300);
		await later();
		const tops: unknown[] = [];
		hostApp.answer("scrollTo", (params) => void tops.push(params));
		await type("Row 3");
		scrolledTo.length = 0;
		await layOutList(180);
		await later();
		expect(tops.length).toBeGreaterThan(0);
		expect(tops[0]).toEqual({ index: 0, smooth: false });
		expect(scrolledTo).toEqual([]);
	});

	it("stays where a finger left it", async () => {
		const { scrolledTo } = await openLong({ defaultValue: "Row 30" });
		await layOutList(300);
		await later();
		await fireEvent(byId("list"), "touchstart");
		scrolledTo.length = 0;
		await layOutList(180);
		await later();
		expect(scrolledTo).toEqual([]);
	});
});

describe("A list of which the app draws only what is on the screen", () => {
	it("goes on with an arrow to an item that isn't drawn yet, and takes that", async () => {
		await render(ComboboxWindow, { systemInfo: { platform: "macOS" } });
		const desktop = startDesktop();
		await desktop.focus(byId("input"));
		await later();
		for (let index = 0; index < 8; index += 1) {
			await desktop.press("ArrowDown");
			await later();
		}
		expect(highlighted()).toEqual(["Row 7"]);
		expect(items()).not.toContain("Row 0");
		await desktop.press("Enter");
		await later();
		expect(typed()).toBe("Row 7");
	});

	it("takes the item tapped after a search", async () => {
		await render(ComboboxWindow);
		await tap("input");
		await type("9");
		expect(items()).toEqual(["Row 9", "Row 19", "Row 29", "Row 39", "Row 49"]);
		await tap("Row 29");
		await later();
		expect(typed()).toBe("Row 29");
	});
});
