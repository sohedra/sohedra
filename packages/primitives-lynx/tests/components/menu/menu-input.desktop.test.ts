import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	checked,
	classesOf,
	drawDesktop,
	highlighted,
	isShown,
	items,
	type MenuPageProps,
	popups,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import type { AppEntry, AppSubmenu } from "./fixtures/menu-entries.svelte";

holdTimers();

const EDIT: readonly AppEntry[] = [
	{ name: "Copy" },
	{ name: "Crop" },
	{ name: "Paste" },
	{ kind: "setting", name: "Wrap" },
];
const searched = (id = "input") => byId(id).text;
const looksFocused = (id = "input") => classesOf(id).includes("ui-highlighted");

/** The menu with a search field on a desktop, opened with a key or a click. */
async function drawOpen(props: MenuPageProps = {}, open: "Enter" | "click" = "click") {
	const page = await drawDesktop({ entries: EDIT, provider: {}, ...props });
	if (open === "click") {
		await page.desktop.click(byId("trigger"));
	} else {
		await page.desktop.press(open);
	}
	await later();
	page.log.length = 0;
	return page;
}

describe("A menu that searches, opened on a desktop", () => {
	it("gives its field the focus after a click, and highlights nothing", async () => {
		const { desktop } = await drawOpen();
		expect([desktop.focused, highlighted(), looksFocused()]).toEqual(["input", [], true]);
	});

	it.each([
		{ key: "ArrowDown", name: "Copy" },
		{ key: "Enter", name: "Copy" },
		{ key: "ArrowUp", name: "Wrap" },
	])("starts on $name with $key, the focus in its field", async ({ key, name }) => {
		const { desktop } = await drawDesktop({ entries: EDIT, provider: {} });
		await desktop.press(key);
		await later();
		expect([desktop.focused, highlighted(), looksFocused()]).toEqual(["input", [name], false]);
	});

	it.each(["Enter", " "])("stays open while %j is held after it opened it", async (key) => {
		const { log, desktop } = await drawDesktop({ entries: EDIT, provider: {} });
		await desktop.press(key);
		await later();
		await desktop.press(key, { repeat: true });
		await later();
		expect([log, isShown("popup"), searched()]).toEqual([
			["open trigger-press", "opened"],
			true,
			"",
		]);
	});

	it("takes the item that one press from the trigger ends on", async () => {
		const { log, desktop } = await drawDesktop({ entries: EDIT, provider: {} });
		await desktop.hold(byId("trigger"));
		await later(400);
		await desktop.release(byId("Paste"));
		expect(log).toContain("Paste");
	});
});

describe("Menu.Input's keys on a desktop", () => {
	it("go through what is listed, and through the field at the ends", async () => {
		const { desktop } = await drawOpen();
		await desktop.type("p");
		expect([items(), highlighted()]).toEqual([["Copy", "Crop", "Paste", "Wrap"], []]);
		await desktop.type("a");
		expect(items()).toEqual(["Paste"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), looksFocused()]).toEqual([["Paste"], false]);
		await desktop.press("ArrowDown");
		expect([highlighted(), looksFocused()]).toEqual([[], true]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Paste"]);
		expect(desktop.focused).toBe("input");
	});

	it("go around within the items with `autoHighlight`", async () => {
		const { desktop } = await drawOpen({ provider: { autoHighlight: true } });
		await desktop.type("c");
		expect(highlighted()).toEqual(["Copy"]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Crop"]);
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Copy"]);
	});

	it("start from an item at once with `autoHighlight` always, and after each change", async () => {
		const { desktop } = await drawOpen({ provider: { autoHighlight: "always" } });
		expect(highlighted()).toEqual(["Copy"]);
		await desktop.press("ArrowDown");
		await desktop.type("w");
		expect(highlighted()).toEqual(["Wrap"]);
		await desktop.click(byId("clear"));
		expect(highlighted()).toEqual(["Copy"]);
	});

	it("press the highlighted item once with Enter, though Lynx confirms the text for it too", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.type("wr");
		await desktop.press("ArrowDown");
		log.length = 0;
		await desktop.press("Enter");
		expect([checked(), log]).toEqual([["Wrap"], ["Wrap true item-press"]]);
	});

	it("press nothing with Enter without a highlight, or on an item that is off", async () => {
		const ontap = vi.fn();
		const { log, desktop } = await drawOpen({
			entries: [{ name: "Copy", disabled: true }],
			parts: { item: { ontap } },
		});
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual(["Copy"]);
		await desktop.press("Enter");
		expect([isShown("popup"), log]).toEqual([true, []]);
		expect(ontap).not.toHaveBeenCalled();
	});

	it("press the highlighted item with Space in an empty field, and type it in a text", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("ArrowUp");
		await desktop.type(" ");
		expect([checked(), byId("input").text]).toEqual([["Wrap"], ""]);
		await desktop.type("wr");
		await desktop.press("ArrowDown");
		await desktop.press(" ");
		expect(checked()).toEqual(["Wrap"]);
	});

	it("go to the ends of the list with Home and End, but leave them to the caret in a text", async () => {
		const { desktop } = await drawOpen();
		await desktop.press("End");
		expect(highlighted()).toEqual([]);
		await desktop.press("ArrowDown");
		await desktop.press("End");
		expect(highlighted()).toEqual(["Wrap"]);
		await desktop.press("Home");
		expect(highlighted()).toEqual(["Copy"]);
		await desktop.type("c");
		await desktop.press("ArrowDown");
		await desktop.press("End");
		expect(highlighted()).toEqual(["Copy"]);
	});

	it.each([
		{ key: "Escape", modifiers: {}, reason: "escape-key" },
		{ key: "Tab", modifiers: { shiftKey: true }, reason: "focus-out" },
	])("close with $key, and give the trigger the focus", async ({ key, modifiers, reason }) => {
		const { log, desktop } = await drawOpen();
		await desktop.type("wr");
		log.length = 0;
		await desktop.press(key, modifiers);
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "trigger"]);
		expect(log).toEqual([`close ${reason}`, "closed", 'query "" popup-close']);
	});

	it("give the trigger the focus with Shift+Tab before the menu has animated out", async () => {
		const { desktop } = await drawOpen();
		startTransitions();
		await desktop.press("Tab", { shiftKey: true });
		expect([isShown("popup"), desktop.focused]).toEqual([true, "trigger"]);
	});

	it("do nothing in a menu on its way out", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		startTransitions();
		await desktop.press("Escape");
		for (const key of ["ArrowDown", "Enter", " "]) {
			await desktop.press(key);
		}
		expect(classesOf("popup")).toContain("ui-closed");
		expect(log).toEqual(["close escape-key"]);
	});

	it.each([
		{ key: "ArrowDown", name: "b" },
		{ key: "ArrowUp", name: "c" },
	])("go from the field of a horizontal menu to $name with $key", async ({ key, name }) => {
		const { desktop } = await drawDesktop({
			orientation: "horizontal",
			provider: {},
			entries: [
				{ name: "a", disabled: true },
				{ name: "b" },
				{ name: "c" },
				{ name: "d", disabled: true },
			],
		});
		await desktop.press("ArrowRight");
		expect(isShown("popup")).toBe(false);
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("ArrowLeft");
		await desktop.press("ArrowLeft");
		expect([desktop.focused, highlighted()]).toEqual(["input", []]);
		await desktop.press(key);
		expect([desktop.focused, highlighted()]).toEqual(["input", [name]]);
	});

	it("leave the highlight where it is for a letter that the app refuses", async () => {
		const { desktop } = await drawOpen({
			provider: { onValueChange: (_query, details) => details.cancel() },
		});
		await desktop.press("ArrowDown");
		await desktop.type("w");
		expect([searched(), highlighted()]).toEqual(["", ["Copy"]]);
	});

	it("leave the focus in the field with a Shift+Tab whose close the app refuses", async () => {
		const { desktop } = await drawOpen({
			onOpenChange: (open, details) => {
				if (!open) {
					details.cancel();
				}
			},
		});
		await desktop.press("Tab", { shiftKey: true });
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("do nothing once the app's own handler stops them", async () => {
		const { desktop } = await drawOpen({
			input: { onkeydown: (event) => event.preventSohedraHandler() },
		});
		await desktop.press("ArrowDown");
		expect(highlighted()).toEqual([]);
	});

	it("scroll to the item they go to", async () => {
		const { desktop } = await drawOpen();
		const scrolls: unknown[] = [];
		hostApp.answer("scrollIntoView", (_params, element) => {
			scrolls.push(element.attribute("data-testid"));
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowDown");
		expect(scrolls).toEqual(["Copy", "Crop"]);
	});

	it("tell onItemHighlighted of each item they go to, and of a match as no key's", async () => {
		const told: unknown[][] = [];
		const { desktop } = await drawOpen({
			provider: { autoHighlight: true },
			onItemHighlighted: (_item, { label, reason }) => void told.push([label, reason]),
		});
		await desktop.type("c");
		await desktop.press("ArrowDown");
		expect(told).toEqual([
			["Copy", "none"],
			["Crop", "keyboard"],
		]);
	});
});

describe("The trigger of an open menu that searches", () => {
	async function drawOnTrigger(props: MenuPageProps = {}) {
		const page = await drawOpen({ modal: false, ...props });
		await page.desktop.focus(byId("trigger"));
		expect(isShown("popup")).toBe(true);
		return page;
	}

	it.each([
		{ key: "ArrowDown", name: "Copy" },
		{ key: "ArrowUp", name: "Wrap" },
	])("gives the field the focus with $key, which goes to $name", async ({ key, name }) => {
		const { desktop } = await drawOnTrigger();
		await desktop.press(key);
		expect([desktop.focused, highlighted()]).toEqual(["input", [name]]);
	});

	it("gives the field the focus and the letter that is typed", async () => {
		const { desktop } = await drawOnTrigger();
		await desktop.press("w");
		expect([desktop.focused, searched(), items()]).toEqual(["input", "w", ["Wrap"]]);
	});

	it("types nothing into a field that is off", async () => {
		const { desktop } = await drawOnTrigger({ input: { disabled: true } });
		await desktop.press("w");
		expect([searched(), items().length]).toEqual(["", 4]);
	});

	it("types nothing into a menu on its way out", async () => {
		const { log, desktop } = await drawOnTrigger();
		startTransitions();
		await desktop.press("Escape");
		await desktop.press("w");
		expect([desktop.focused, log]).toEqual(["trigger", ["close escape-key"]]);
	});

	it("types nothing into a menu on its way out from a button left with the focus", async () => {
		const { log, desktop } = await drawOpen({ hasFooter: true, popup: { finalFocus: false } });
		startTransitions();
		await desktop.focus(byId("footer"));
		await desktop.press("Escape");
		await desktop.press("w");
		expect([desktop.focused, log]).toEqual(["footer", ["close escape-key"]]);
	});

	it("keeps the focus for the keys of another use, and once the app's handler stops one", async () => {
		const { desktop, rerender } = await drawOnTrigger();
		await desktop.press("ArrowRight");
		await desktop.press("Tab");
		expect([desktop.focused, highlighted(), looksFocused()]).toEqual(["trigger", [], false]);
		await rerender({ trigger: { onkeydown: (event) => event.preventSohedraHandler() } });
		await desktop.press("ArrowDown");
		expect([desktop.focused, highlighted()]).toEqual(["trigger", []]);
	});
});

describe("The mouse over a menu that searches", () => {
	it("highlights an item and leaves the focus in the field, for Enter to press it", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.press("ArrowDown");
		expect(looksFocused()).toBe(false);
		await desktop.hover(byId("Paste"));
		expect([highlighted(), desktop.focused, looksFocused()]).toEqual([["Paste"], "input", true]);
		await desktop.press("Enter");
		expect(log).toContain("Paste");
	});

	it("takes the highlight away as it leaves, so Enter presses nothing", async () => {
		const { log, desktop } = await drawOpen();
		await desktop.hover(byId("Paste"));
		await desktop.hover(byId("input"));
		await later();
		expect([highlighted(), desktop.focused]).toEqual([[], "input"]);
		await desktop.press("Enter");
		expect(log).toEqual([]);
	});

	it("leaves the highlight as it leaves with `autoHighlight` always", async () => {
		const { desktop } = await drawOpen({ provider: { autoHighlight: "always" } });
		await desktop.hover(byId("Paste"));
		await desktop.hover(null);
		await later();
		expect(highlighted()).toEqual(["Paste"]);
	});

	it.each([
		{ on: "a setting", id: "Wrap", props: {} },
		{ on: "the list", id: "list", props: {} },
		{ on: "the popup's own ground", id: "popup", props: {} },
		{ on: "Clear", id: "clear", props: { provider: { defaultValue: "c" } } },
	])("leaves the focus in the field with a click on $on", async ({ id, props }) => {
		const { desktop } = await drawOpen(props);
		await desktop.click(byId(id));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("leaves the focus on a button beside the items", async () => {
		const { desktop } = await drawOpen({ hasFooter: true });
		await desktop.focus(byId("footer"));
		await desktop.hover(byId("list"));
		expect(desktop.focused).toBe("footer");
	});

	it("gives the field the focus as it comes in, and as the popup or an item is asked to take it", async () => {
		const { desktop } = await drawOpen({ modal: false });
		await desktop.focus(byId("trigger"));
		await desktop.hover(byId("popup"));
		expect(desktop.focused).toBe("input");
		await desktop.focus(byId("popup"));
		await later();
		expect(desktop.focused).toBe("input");
		await desktop.focus(byId("Copy"));
		expect(desktop.focused).toBe("input");
	});
});

const WITH_SUBMENUS: readonly AppEntry[] = [
	{ name: "Copy" },
	{ kind: "submenu", name: "Size", entries: [{ name: "Small" }, { name: "Large" }] },
	{ kind: "submenu", name: "Color", provider: {}, entries: [{ name: "Amber" }, { name: "Blue" }] },
	{ name: "Paste" },
];

describe("Submenus of a menu that searches, on a desktop", () => {
	/** The menu's field with the highlight on the submenu `name`. */
	async function drawAt(name: string, text = "") {
		const page = await drawOpen({ entries: WITH_SUBMENUS });
		if (text) {
			await page.desktop.type(text);
		}
		while (highlighted()[0] !== name) {
			await page.desktop.press("ArrowDown");
		}
		page.log.length = 0;
		return page;
	}

	it.each([
		{ key: "ArrowRight", reason: "list-navigation" },
		{ key: "Enter", reason: "trigger-press" },
	])("open with $key once, on their first item", async ({ key, reason }) => {
		const { log, desktop } = await drawAt("Size");
		await desktop.press(key);
		await later();
		expect(popups()).toEqual(["popup", "Size popup"]);
		expect([highlighted(), desktop.focused]).toEqual([["Small"], "Small"]);
		expect(log).toEqual([`Size open ${reason}`]);
	});

	it.each(["ArrowLeft", "Escape"])(
		"close with %s, back to the field, their trigger highlighted",
		async (key) => {
			const { desktop } = await drawAt("Size");
			await desktop.press("ArrowRight");
			await later();
			await desktop.press(key);
			await later();
			expect(popups()).toEqual(["popup"]);
			expect([highlighted(), desktop.focused]).toEqual([["Size"], "input"]);
			await desktop.press("ArrowDown");
			expect(highlighted()).toEqual(["Color"]);
			await desktop.type("co");
			expect(items()).toEqual(["Copy", "Color"]);
		},
	);

	it("leave the arrow to the caret while there is a text, but open with Enter", async () => {
		const { desktop } = await drawAt("Size", "si");
		await desktop.press("ArrowRight");
		expect(popups()).toEqual(["popup"]);
		await desktop.press("Enter");
		expect(popups()).toEqual(["popup", "Size popup"]);
	});

	it.each(["ArrowRight", "Enter"])(
		"that search give their own field the focus with %s",
		async (key) => {
			const { desktop } = await drawAt("Color");
			await desktop.press(key);
			await later();
			expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
			expect(highlighted()).toEqual(["Amber"]);
			await desktop.type("bl");
			expect(items()).toEqual(["Copy", "Size", "Color", "Paste", "Blue"]);
			expect(searched()).toBe("");
		},
	);

	it("that search go back with the arrow only without a text, and with Escape always", async () => {
		const { desktop } = await drawAt("Color");
		await desktop.press("ArrowRight");
		await later();
		await desktop.type("bl");
		await desktop.press("ArrowLeft");
		expect(popups()).toEqual(["popup", "Color popup"]);
		await desktop.press("Escape");
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["Color"], "input"]);
		await desktop.press("ArrowRight");
		await later();
		expect([searched("Color input"), popups().length]).toEqual(["", 2]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["Color"], "input"]);
	});

	it("that search close with Shift+Tab, back to the field of the menu at once", async () => {
		const { desktop } = await drawAt("Color");
		await desktop.press("ArrowRight");
		await later();
		startTransitions();
		await desktop.press("Tab", { shiftKey: true });
		expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "input"]);
		await fireEvent(byId("Color popup"), "transitionend");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "input"]);
	});

	it("that search go through their own items with the arrows", async () => {
		const { desktop } = await drawAt("Color");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Blue"], "Color input"]);
		await desktop.press("ArrowUp");
		expect(highlighted()).toEqual(["Amber"]);
	});

	it.each(["Size", "Color"])("tell nothing for the arrow back on %s while closed", async (name) => {
		const { log, desktop } = await drawAt(name);
		await desktop.press("ArrowLeft");
		expect([highlighted(), log]).toEqual([[name], []]);
	});

	it("leave no highlight behind as Escape closes the menu around them too", async () => {
		const told: unknown[] = [];
		const { desktop } = await drawOpen({
			entries: [
				{
					kind: "submenu",
					name: "Size",
					entries: [{ name: "Small" }],
					root: { closeParentOnEsc: true },
				},
			],
			onItemHighlighted: (_item, { label }) => void told.push(label),
		});
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("Escape");
		await later();
		expect([popups(), told]).toEqual([[], ["Size", undefined]]);
	});

	it("leave the field no highlight as the app opens one again on its way out", async () => {
		const size = (root: AppSubmenu["root"]) => [{ ...WITH_SUBMENUS[1], root } as AppEntry];
		const { desktop, rerender } = await drawOpen({ entries: size({}) });
		await desktop.press("ArrowDown");
		await desktop.press("ArrowRight");
		await later();
		startTransitions();
		await desktop.press("Escape");
		expect(highlighted()).toEqual(["Size"]);
		await rerender({ entries: size({ open: true }) });
		expect([desktop.focused, highlighted()]).toEqual(["Small", []]);
	});

	it("that search take the focus again with ArrowRight while the app keeps them open", async () => {
		const { desktop } = await drawOpen({
			entries: [
				{
					kind: "submenu",
					name: "Color",
					provider: {},
					entries: [{ name: "Amber" }],
					root: { onOpenChange: (open, details) => (open ? undefined : details.cancel()) },
				},
			],
		});
		await desktop.click(byId("Color"));
		await later();
		await desktop.click(byId("input"));
		await desktop.press("ArrowDown");
		expect([popups().length, desktop.focused, highlighted()]).toEqual([2, "input", ["Color"]]);
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("Color input");
	});

	it("close with the whole menu once an item in them is pressed", async () => {
		const { log, desktop } = await drawAt("Color");
		await desktop.press("ArrowRight");
		await later();
		await desktop.press("Enter");
		await later();
		expect([popups(), desktop.focused]).toEqual([[], "trigger"]);
		expect(log).toContain("Amber");
	});

	it("open with a click, which gives the plain one no focus and the other's field one", async () => {
		const { desktop } = await drawOpen({ entries: WITH_SUBMENUS });
		await desktop.click(byId("Size"));
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "Size popup"], "input"]);
		await desktop.click(byId("Color"));
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
	});

	it("stay open with the focus in their field as the mouse comes back to their trigger", async () => {
		const { desktop } = await drawOpen({ entries: WITH_SUBMENUS });
		await desktop.click(byId("Color"));
		await later();
		await desktop.hover(byId("Blue"));
		await desktop.hover(byId("Color"));
		await later(1000);
		expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
	});

	it("hand the focus back too when their closed items stay on the page", async () => {
		const { desktop } = await drawOpen({
			entries: [{ kind: "submenu", name: "Size", entries: [{ name: "Small" }], keepMounted: true }],
		});
		await desktop.click(byId("Size"));
		await later();
		await desktop.hover(byId("Small"));
		expect(desktop.focused).toBe("Small");
		await desktop.press("Escape");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "input"]);
	});

	it.each([undefined, null])(
		"leave the focus in the next one that a click opened while they animate out, `finalFocus` %s",
		async (finalFocus) => {
			const { desktop } = await drawOpen({
				entries: WITH_SUBMENUS.map((entry) =>
					entry.name === "Size" ? { ...entry, popup: { finalFocus } } : entry,
				),
			});
			await desktop.click(byId("Size"));
			await later();
			await desktop.hover(byId("Small"));
			startTransitions();
			await desktop.click(byId("Color"));
			await later();
			expect(desktop.focused).toBe("Color input");
			await fireEvent(byId("Size popup"), "transitionend");
			await later();
			expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
		},
	);

	it("close as the mouse stays on another item, and hand the focus back", async () => {
		const { desktop } = await drawOpen({ entries: WITH_SUBMENUS });
		await desktop.click(byId("Size"));
		await later();
		await desktop.hover(byId("Small"));
		expect(desktop.focused).toBe("Small");
		await desktop.hover(byId("Paste"));
		await later(300);
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["Paste"], "input"]);
	});
});

describe("A submenu that searches in a plain menu", () => {
	const entries: readonly AppEntry[] = [
		{ name: "Copy" },
		{
			kind: "submenu",
			name: "Color",
			provider: {},
			entries: [{ name: "Amber" }, { name: "Blue" }],
		},
		{ name: "Paste" },
	];
	async function drawAtColor(props: MenuPageProps = {}) {
		const page = await drawDesktop({ entries, ...props });
		await page.desktop.press("Enter");
		await later();
		await page.desktop.press(props.orientation === "horizontal" ? "ArrowRight" : "ArrowDown");
		expect(page.desktop.focused).toBe("Color");
		return page;
	}

	it("opens with the arrow into its field, and closes with the other, back to its trigger", async () => {
		const { desktop } = await drawAtColor();
		await desktop.press("ArrowRight");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["Color"], "Color"]);
		await desktop.press("ArrowDown");
		expect(desktop.focused).toBe("Paste");
	});

	it("leaves the focus on its trigger while its closed field stays on the page", async () => {
		const { log, desktop } = await drawDesktop({
			entries: entries.map((entry) => ({ ...entry, keepMounted: true })),
		});
		await desktop.press("Enter");
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("Color");
		log.length = 0;
		await desktop.press("ArrowLeft");
		expect([popups(), log]).toEqual([["popup"], []]);
	});

	it("opens with the left arrow and closes with the right one from right to left", async () => {
		const { desktop } = await drawAtColor({ direction: "rtl" });
		await desktop.press("ArrowRight");
		expect(popups()).toEqual(["popup"]);
		await desktop.press("ArrowLeft");
		await later();
		expect(desktop.focused).toBe("Color input");
		await desktop.press("ArrowRight");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Color"]);
	});

	it("opens downwards from a horizontal menu", async () => {
		const { desktop } = await drawAtColor({ orientation: "horizontal" });
		await desktop.press("ArrowDown");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "Color popup"], "Color input"]);
	});

	it("goes back with an arrow right after the one that opened it", async () => {
		const { desktop } = await drawAtColor();
		await desktop.press("ArrowRight");
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Color"]);
	});

	it("closes before the submenu around it, one for each arrow, however quick", async () => {
		const { log, desktop } = await drawDesktop({
			entries: [{ kind: "submenu", name: "View", entries }],
		});
		for (const key of ["Enter", "ArrowRight", "ArrowDown"]) {
			await desktop.press(key);
			await later();
		}
		log.length = 0;
		await desktop.press("ArrowRight");
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup", "View popup"], "Color"]);
		expect(log).toEqual(["Color open list-navigation", "Color close list-navigation"]);
		await desktop.press("ArrowLeft");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "View"]);
	});

	it("opens once for a click and an arrow right after it", async () => {
		const { log, desktop } = await drawAtColor();
		await desktop.click(byId("Color"));
		await desktop.press("ArrowRight");
		await later();
		expect(log.filter((entry) => entry.startsWith("Color"))).toEqual(["Color open trigger-press"]);
		expect(desktop.focused).toBe("Color input");
	});

	it("closes with Escape, back to its trigger, though a text is typed", async () => {
		const { desktop } = await drawAtColor();
		await desktop.press("Enter");
		await later();
		await desktop.type("bl");
		await desktop.press("Escape");
		await later();
		expect([popups(), desktop.focused]).toEqual([["popup"], "Color"]);
	});
});

describe("The arrow that closes a submenu of a horizontal menu", () => {
	it.each([
		{ menu: "searches", submenu: "doesn't", focused: "input" },
		{ menu: "searches", submenu: "does", focused: "input" },
		{ menu: "doesn't search", submenu: "does", focused: "Copy" },
	])(
		"also goes on in the menu, which $menu, where the submenu $submenu",
		async ({ menu, submenu, focused }) => {
			const { desktop } = await drawDesktop({
				orientation: "horizontal",
				provider: menu === "searches" ? {} : undefined,
				entries: [
					{ name: "Copy" },
					{
						kind: "submenu",
						name: "Color",
						provider: submenu === "does" ? {} : undefined,
						entries: [{ name: "Amber" }],
					},
					{ name: "Paste" },
				],
			});
			await desktop.press("Enter");
			await later();
			await desktop.press("ArrowRight");
			expect(highlighted()).toEqual(["Color"]);
			await desktop.press("ArrowDown");
			await later();
			expect([popups().length, highlighted()]).toEqual([2, ["Amber"]]);
			await desktop.press("ArrowLeft");
			await later();
			expect([popups(), highlighted(), desktop.focused]).toEqual([["popup"], ["Copy"], focused]);
		},
	);

	it("goes nowhere when the app refuses the close", async () => {
		const { desktop } = await drawDesktop({
			orientation: "horizontal",
			entries: [
				{ name: "Copy" },
				{
					kind: "submenu",
					name: "Color",
					provider: {},
					entries: [{ name: "Amber" }],
					root: { onOpenChange: (open, details) => (open ? undefined : details.cancel()) },
				},
			],
		});
		for (const key of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft"]) {
			await desktop.press(key);
			await later();
		}
		expect([popups().length, highlighted()]).toEqual([2, ["Amber"]]);
		expect(desktop.focused).toBe("Color input");
	});
});
