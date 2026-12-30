import { fireEvent, hostApp, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawPhone, goBack, items, tap, type SelectPageProps } from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const rows = (count: number, name = "Row") =>
	Array.from({ length: count }, (_, index) => ({
		value: `${name} ${index}`,
		label: `${name} ${index}`,
	}));

/** The select with a popup that has its place, and what its list was scrolled to. */
async function openLong(props: SelectPageProps = {}) {
	const drawn = await drawPhone({ options: rows(40), ...props });
	const scrolledTo: unknown[] = [];
	hostApp.answer("scrollIntoView", (_, element) => {
		scrolledTo.push(element.attribute("data-testid"));
	});
	const open = async () => {
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await tap("trigger");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 200, height: 300 });
	};
	await open();
	return { ...drawn, scrolledTo, open };
}
const layOutList = (height: number) =>
	fireEvent.layout(byId("list"), { left: 0, top: 0, width: 200, height });

describe("Select.List", () => {
	it("scrolls up and down", async () => {
		await openLong();
		expect(byId("list").tag).toBe("scroll-view");
		expect(byId("list").attribute("scroll-orientation")).toBe("vertical");
	});

	it("is shown at once with nothing selected", async () => {
		await openLong();
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("is hidden until it has jumped to the selected item", async () => {
		await openLong({ defaultValue: "Row 30" });
		const jumps: unknown[] = [];
		hostApp.answer("scrollIntoView", ({ scrollIntoViewOptions }, element) => {
			const { behavior } = scrollIntoViewOptions as { behavior: string };
			jumps.push([element.attribute("data-testid"), behavior]);
		});
		expect(byId("list")).toHaveStyle({ opacity: "0" });
		await layOutList(300);
		await later(0);
		expect(jumps).toEqual([["Row 30", "none"]]);
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("stays where a finger left it when it is laid out again", async () => {
		const { scrolledTo } = await openLong({ defaultValue: "Row 30" });
		await layOutList(300);
		await later();
		await fireEvent(byId("list"), "touchstart");
		scrolledTo.length = 0;
		await layOutList(180);
		await later();
		expect(scrolledTo).toEqual([]);
	});

	it("is shown after 100 ms at the latest, though Lynx lays it out over and over", async () => {
		await openLong({ defaultValue: "Row 30" });
		for (let height = 10; height < 60; height += 10) {
			await layOutList(height);
		}
		await later(99);
		await layOutList(60);
		await later(1);
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("opens at its start once other items came and the value went", async () => {
		const { scrolledTo, rerender, open } = await openLong({ value: "Row 30" });
		await layOutList(300);
		await later();
		expect(new Set(scrolledTo)).toEqual(new Set(["Row 30"]));
		await goBack();
		scrolledTo.length = 0;
		await rerender({ options: rows(40, "Line"), value: null });
		await open();
		await layOutList(300);
		await later();
		expect(scrolledTo).toEqual([]);
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("opens at its start with a value that none of its new items has", async () => {
		const { scrolledTo, rerender, open } = await openLong({ value: "Row 30" });
		await goBack();
		scrolledTo.length = 0;
		await rerender({ options: rows(40, "Line") });
		await open();
		await layOutList(300);
		await later();
		expect(items()[0]).toBe("Line 0");
		expect(scrolledTo).toEqual([]);
		expect(byId("list")).toHaveStyle({ opacity: "1" });
	});

	it("scrolls to the selected item on each opening", async () => {
		const { scrolledTo, open } = await openLong({ defaultValue: "Row 30" });
		await goBack();
		await later();
		scrolledTo.length = 0;
		await open();
		await layOutList(300);
		await later();
		expect(scrolledTo).toContain("Row 30");
	});

	it("scrolls alone: the page's own scroll places the popup again and leaves the list", async () => {
		const { scrolledTo } = await openLong({ defaultValue: "Row 30" });
		await layOutList(300);
		await later();
		scrolledTo.length = 0;
		await userEvent.scrollTo(byId("page"), { y: 40 });
		await later();
		expect(scrolledTo).toEqual([]);
	});
});
