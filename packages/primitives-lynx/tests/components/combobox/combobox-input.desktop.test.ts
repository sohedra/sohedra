import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	chips,
	classesOf,
	type ComboboxPageProps,
	drawDesktop,
	highlighted,
	isShown,
	items,
	layOutItems,
	selected,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES } from "./fixtures/app-combobox.svelte";

holdTimers();

const [FIRST, LAST] = [CITIES[0]!, CITIES.at(-1)!];

/** Drawn open, by a click on the input. */
async function drawOpen(props: ComboboxPageProps = {}) {
	const page = await drawDesktop(props);
	await page.desktop.click(byId(props.isInside ? "trigger" : "input"));
	await later();
	page.log.length = 0;
	return page;
}

describe("The arrows in the input", () => {
	it.each([
		{ key: "ArrowDown", name: FIRST },
		{ key: "ArrowUp", name: LAST },
	])("open the list with $key, on $name, and Enter takes it", async ({ key, name }) => {
		const { log, desktop } = await drawDesktop();
		await desktop.press(key);
		await later();
		expect([highlighted(), desktop.focused]).toEqual([[name], "input"]);
		await desktop.press("Enter");
		await later();
		expect(log).toEqual([
			"open list-navigation",
			"opened",
			`"${name}" item-press`,
			"close item-press",
			"closed",
		]);
		expect(typed()).toBe(name);
	});

	it("move by one item, and pass through the input at the ends", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Athens"]);
		await desktop.press("ArrowUp");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual([LAST]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual([]);
	});

	it("stop at the ends with `loopFocus` off", async () => {
		const { desktop } = await drawOpen({ loopFocus: false });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual([FIRST]);
		for (const _ of CITIES) {
			await desktop.press("ArrowDown");
		}
		expect(highlighted()).toEqual([LAST]);
	});

	it("go around within the items with `autoHighlight`", async () => {
		const { desktop } = await drawOpen({ autoHighlight: true });
		await desktop.type("b");
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Bologna"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Berlin"]);
	});

	it("reach an item that is off, which Enter doesn't take", async () => {
		const { log, desktop } = await drawOpen({ off: ["Athens"] });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Athens"]);
		await desktop.press("Enter");
		expect([isShown("popup"), log]).toEqual([true, []]);
	});

	it("start on the selected item, and go on from it", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "Berlin" });
		await desktop.press("ArrowDown");
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
	});

	it("follow the items in the order the app has put them", async () => {
		const { desktop, rerender } = await drawOpen({ isListed: false });
		await rerender({ items: CITIES.toReversed() });
		await layOutItems();
		await later();
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual([LAST]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Bologna"]);
	});

	it("do nothing while the combobox is off", async () => {
		const { log, desktop, rerender } = await drawDesktop();
		await rerender({ disabled: true });
		await desktop.press("ArrowDown");
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
	});
});

describe("Home and End", () => {
	it("move the caret of an input beside the popup, and not the highlight", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("End");
		expect(highlighted()).toEqual([FIRST]);
	});

	it("go to the first and the last item from an input in the popup", async () => {
		const { desktop } = await drawOpen({ isInside: true });
		await desktop.press("End");
		expect(highlighted()).toEqual([LAST]);
		await desktop.press("Home");
		expect(highlighted()).toEqual([FIRST]);
	});
});

describe("Enter in the input", () => {
	it("closes the list without a highlight, and leaves the value", async () => {
		const { log, desktop } = await drawOpen({ defaultValue: "Berlin" });
		await desktop.type("x");
		await desktop.press("Enter");
		await later();
		expect([isShown("popup"), typed()]).toEqual([false, "Berlin"]);
		expect(log).toEqual(["close none", "closed"]);
	});

	it("does nothing while the list is closed", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		await later();
		expect(log).toEqual([]);
	});

	it("takes nothing with a modifier", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("Enter", { shiftKey: true });
		expect(log).toEqual([]);
	});

	it.each(["Enter", " "])("takes an item once however long %j is held", async (key) => {
		const { log, desktop } = await drawOpen({ multiple: true });
		await desktop.press("ArrowDown");
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		expect([log, typed()]).toEqual([[`["${FIRST}"] item-press`], ""]);
	});

	it("held down on the trigger opens the popup, and leaves it open", async () => {
		const { log, desktop } = await drawDesktop({ isInside: true, defaultValue: LAST });
		await desktop.press("Enter");
		await later();
		await desktop.press("Enter", { repeat: true });
		await later();
		expect([log, desktop.focused]).toEqual([["open trigger-press", "opened"], "input"]);
	});

	it("takes the first match of a text with `autoHighlight`", async () => {
		const { desktop } = await drawDesktop({ autoHighlight: true });
		await desktop.type("bo");
		await desktop.press("Enter");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["Bologna", false]);
	});
});

describe("A Space in the input", () => {
	it("takes the highlighted item while the input is empty, again and again, and isn't typed", async () => {
		const { log, desktop } = await drawOpen({ multiple: true });
		await desktop.press("ArrowDown");
		await desktop.type(" ");
		expect([selected(), typed(), highlighted()]).toEqual([[FIRST], "", [FIRST]]);
		await desktop.type(" ");
		expect([selected(), typed(), isShown("popup")]).toEqual([[], "", true]);
		expect(log).toEqual([`["${FIRST}"] item-press`, "[] item-press"]);
	});

	it("leaves a text alone that comes without a key after it, such as a pasted one", async () => {
		const { desktop } = await drawOpen({ multiple: true });
		await desktop.press("ArrowDown");
		await desktop.type(" ");
		await fireEvent(byId("input"), "input", { value: "bo" });
		expect(items()).toEqual(["Bologna"]);
	});

	it("leaves the name of the item it takes as it is", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.type(" ");
		await later();
		expect([typed(), isShown("popup")]).toEqual([FIRST, false]);
		expect(log).toEqual([`"${FIRST}" item-press`, "close item-press", "closed"]);
	});

	it("does nothing without a highlight, and is typed in a text and in a closed combobox", async () => {
		const { desktop } = await drawOpen();
		await desktop.type(" ");
		expect([typed(), isShown("popup")]).toEqual(["", true]);
		await desktop.type("são p");
		expect([typed(), items()]).toEqual(["são p", ["São Paulo"]]);
	});
});

describe("Escape in the input", () => {
	it("closes the list, then empties the text and the value", async () => {
		const { log, desktop } = await drawOpen({ defaultValue: "Berlin" });
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), typed(), desktop.focused]).toEqual([false, "Berlin", "input"]);
		await desktop.press("Escape");
		await later();
		expect([typed(), log]).toEqual(["", ["close escape-key", "closed", "null escape-key"]]);
	});

	it("puts the value's name back in place of what was typed", async () => {
		const { desktop } = await drawOpen({ defaultValue: "Berlin" });
		await desktop.type("x");
		await desktop.press("Escape");
		await later();
		expect(typed()).toBe("Berlin");
	});

	it("empties several values at once", async () => {
		const { desktop } = await drawDesktop({ multiple: true, defaultValue: ["Athens", "Berlin"] });
		await desktop.press("Escape");
		expect(chips()).toEqual([]);
	});

	it.each([{ readOnly: true }, { onOpenChange: undefined, disabled: true }])(
		"empties nothing with %o",
		async (props) => {
			const { log, desktop, rerender } = await drawDesktop({ defaultValue: "Berlin" });
			await rerender(props);
			await desktop.press("Escape");
			expect([log, typed()]).toEqual([[], "Berlin"]);
		},
	);
});

describe("Typing in the input on a desktop", () => {
	it("takes the highlight away, and starts the list from the top", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowUp");
		const scrolls = vi.fn();
		hostApp.answer("scrollTo", scrolls);
		await desktop.type("b");
		expect([highlighted(), items()]).toEqual([[], ["Berlin", "Bologna"]]);
		expect(scrolls).toHaveBeenCalledExactlyOnceWith({ index: 0, smooth: false }, expect.anything());
	});

	it("empties the value with the text, which Escape doesn't bring back", async () => {
		const { log, desktop } = await drawDesktop({ defaultValue: "Berlin" });
		await type("");
		await later();
		expect(log).toContain("null input-clear");
		await desktop.press("Escape");
		await later();
		expect([typed(), isShown("popup")]).toEqual(["", false]);
	});
});

describe("A text that an input method composes on a desktop", () => {
	const compose = (value: string, isComposing = true) =>
		fireEvent(byId("input"), "input", { value, isComposing });

	it("filters once it is there, and is left alone until then", async () => {
		const { desktop } = await drawOpen({ autoHighlight: true });
		const written = vi.fn();
		hostApp.answer("setValue", written);
		await compose("bo");
		expect(items()).toEqual(CITIES);
		await compose("bo", false);
		expect([items(), highlighted()]).toEqual([["Bologna"], ["Bologna"]]);
		expect(written).not.toHaveBeenCalled();
		expect(desktop.focused).toBe("input");
	});

	it("has its keys to itself: Enter, the arrows and Escape", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		await compose("b");
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), highlighted(), log]).toEqual([true, [], []]);
	});
});

describe("Combobox.Input", () => {
	it("says what the app styles it by", async () => {
		const { desktop, rerender } = await drawOpen({ required: true });
		expect(classesOf("input")).toContain("ui-required");
		await desktop.type("xyz");
		expect(classesOf("input")).toContain("ui-list-empty");
		expect(isShown("empty")).toBe(true);
		await rerender({ required: false, readOnly: true });
		expect(classesOf("input")).toContain("ui-readonly");
		expect(classesOf("input")).not.toContain("ui-required");
	});

	it("is off with its own `disabled`, while the trigger still opens the popup", async () => {
		const { log, desktop } = await drawDesktop({ input: { disabled: true } });
		await desktop.click(byId("input"));
		await later();
		expect([log, classesOf("input").includes("ui-disabled")]).toEqual([[], true]);
		await desktop.click(byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it("hands the app its own events before it answers them", async () => {
		const heard: string[] = [];
		const { desktop } = await drawDesktop({
			input: {
				onkeydown: (event) => {
					heard.push(event.key);
					event.preventSohedraHandler();
				},
			},
		});
		await desktop.press("ArrowDown");
		await later();
		expect([heard, isShown("popup")]).toEqual([["ArrowDown"], false]);
	});
});
