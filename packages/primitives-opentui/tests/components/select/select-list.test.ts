import type { ScrollBoxRenderable } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectScrolled from "./fixtures/select-scrolled.svelte";

const lines = (from: number, count = 30) =>
	Array.from({ length: count }, (_, index) => ({
		value: from + index,
		label: `Line ${from + index}`,
	}));
const long = { items: lines(0), list: { maxHeight: 5 } };
/** The names in the open list, without their marks. */
const names = (listed: string[] | null) => listed?.map((line) => line.replace(/[›✓]/g, "").trim());

describe("Select.List", () => {
	it("opens on the first chosen item of a multiple select, in sight", async () => {
		const { click, highlighted, chosen } = await drawSelect(SelectApp, {
			...long,
			root: { multiple: true, defaultValue: [25, 12] },
		});
		await click("trigger");
		expect(highlighted()).toEqual(["Line 12"]);
		expect(chosen()).toEqual(["Line 12"]);
	});

	it("opens on the chosen item again each time", async () => {
		const { click, press, highlighted, listed } = await drawSelect(SelectApp, {
			...long,
			value: 20,
		});
		await click("trigger");
		await press("Home");
		expect(names(listed())?.[0]).toBe("Line 0");
		await press("Escape");
		await click("trigger");
		expect(highlighted()).toEqual(["Line 20"]);
	});

	it.each([
		{ name: "the value went with them", props: { value: 25 } },
		{ name: "the app kept a value that has no item", props: { value: 25, keepsValue: true } },
	])("opens at its start once its items are replaced, when $name", async ({ props: given }) => {
		const { props, act, click, press, listed } = await drawSelect(SelectApp, {
			...long,
			...given,
		});
		await click("trigger");
		expect(names(listed())).toContain("Line 25");
		await press("Escape");
		props.items = lines(100);
		await act();
		await click("trigger");
		expect(names(listed())?.[0]).toBe("Line 100");
	});

	it("scrolls under the mouse wheel, and an item it brought is chosen by a click", async () => {
		const { act, mouse, click, boxOf, listed, label } = await drawSelect(SelectApp, long);
		await click("trigger");
		const [x, y] = boxOf("list");
		for (let i = 0; i < 6; i++) {
			await act(() => mouse.scroll(x + 2, y + 1, "down"));
		}
		const shown = names(listed())!;
		expect(shown).not.toContain("Line 0");
		await click(`item ${shown[1]}`);
		expect(label()).toBe(shown[1]!.replace("Line ", ""));
	});

	it("scrolls for an arrow, and what is around it doesn't", async () => {
		const { find, focus, press, linesOf } = await drawSelect(SelectScrolled, {
			modal: false,
		});
		await focus("trigger");
		await press("Enter");
		for (let i = 0; i < 4; i++) {
			await press("Down");
		}
		expect(linesOf("list")).toEqual(["Theme 2", "Theme 3", "Theme 4"]);
		expect((find("page") as ScrollBoxRenderable).scrollTop).toBe(0);
	});

	it("is as high as its items when there is room for them", async () => {
		const { click, boxOf } = await drawSelect(SelectApp, {});
		await click("trigger");
		expect(boxOf("list")[3]).toBe(3);
	});

	it("is what a long select needs to scroll: without it the popup still keeps to the screen", async () => {
		const { click, boxOf } = await drawSelect(SelectApp, { items: lines(0), inList: false });
		await click("trigger");
		const [, y, , height] = boxOf("popup");
		expect(y + height).toBeLessThanOrEqual(20);
	});
});

describe("the page behind an open select", () => {
	/** The scrolled page, and how many lines it is scrolled after a turn of the wheel beside the popup. */
	async function draw(modal: boolean) {
		const select = await drawSelect(SelectScrolled, { modal });
		const page = select.find("page") as ScrollBoxRenderable;
		return {
			...select,
			scrolledBy: async () => {
				const before = page.scrollTop;
				await select.act(() => select.mouse.scroll(30, 12, "down"));
				return page.scrollTop - before;
			},
		};
	}

	it("stays where it is under the wheel while a modal one is open, and scrolls again after", async () => {
		const { click, press, scrolledBy } = await draw(true);
		await click("trigger");
		expect(await scrolledBy()).toBe(0);
		await press("Escape");
		await click("trigger");
		expect(await scrolledBy()).toBe(0);
		await press("Escape");
		expect(await scrolledBy()).toBeGreaterThan(0);
	});

	it("scrolls with `modal={false}`", async () => {
		const { click, scrolledBy } = await draw(false);
		await click("trigger");
		expect(await scrolledBy()).toBeGreaterThan(0);
	});
});
