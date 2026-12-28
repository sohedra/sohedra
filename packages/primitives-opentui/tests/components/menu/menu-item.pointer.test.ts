import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import type { PressEvent } from "../../../src/foundation/button/index.js";
import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import type { AppItem } from "./fixtures/menu-app.svelte";
import MenuWithSlider from "./fixtures/menu-with-slider.svelte";

const NAMES = ["Copy", "Cut", "Paste"];
/** The items, each with `props`. */
const itemsWith = (props: AppItem["props"]) => NAMES.map((label) => ({ label, props }));
const LINES = Array.from({ length: 30 }, (_, index) => ({ label: `Line ${index}` }));

/** The app with its menu opened by a click, the mouse still on the trigger. */
async function drawOpen(props: AppProps = {}) {
	const menu = await drawMenu(props);
	await menu.openByMouse();
	return menu;
}

describe("Menu.Item", () => {
	describe("under the moving mouse", () => {
		it("is highlighted and has focus, and only it", async () => {
			const { hover, highlighted, focused } = await drawOpen();
			await hover("item Cut");
			expect(highlighted()).toEqual(["Cut"]);
			expect(focused()).toBe("item Cut");
			await hover("item Paste");
			expect(highlighted()).toEqual(["Paste"]);
			expect(focused()).toBe("item Paste");
		});

		it("isn't highlighted with `highlightItemOnHover={false}`, and a click still presses it", async () => {
			const { log, hover, click, highlighted } = await drawOpen({
				root: { highlightItemOnHover: false },
			});
			await hover("item Cut");
			expect(highlighted()).toEqual([]);
			await click("item Cut");
			expect(log).toEqual(["Cut", "false:item-press"]);
		});

		it("loses the highlight as the mouse leaves the list, and Enter then presses nothing", async () => {
			const { log, hover, press, highlighted, listed, focused } = await drawOpen();
			await hover("item Cut");
			await hover("page", 30);
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("popup");
			await press("Enter");
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("hands the highlight to the next one without a moment between", async () => {
			const told: (string | undefined)[] = [];
			const { hover } = await drawOpen({
				root: { onItemHighlighted: (_, { label }) => void told.push(label) },
			});
			await hover("item Copy", 3);
			await hover("item Cut", 3);
			await hover("item Cut", 5);
			await hover("item Paste", 0);
			expect(told).toEqual(["Copy", "Cut", "Paste"]);
		});

		it("takes no focus from another control in the popup as the mouse leaves the list", async () => {
			const { hover, focus, focused, highlighted } = await drawOpen({ popupButton: true });
			await hover("item Cut");
			await focus("undo");
			await hover("page", 30);
			expect(focused()).toBe("undo");
			expect(highlighted()).toEqual([]);
		});

		it("is where the keys go on from, and the mouse takes the highlight back after them", async () => {
			const { log, hover, press, highlighted } = await drawOpen();
			await hover("item Copy");
			await press("Down");
			expect(highlighted()).toEqual(["Cut"]);
			await hover("page", 30);
			expect(highlighted()).toEqual(["Cut"]);
			await hover("item Paste");
			await press("Enter");
			expect(log).toEqual(["Paste", "false:item-press"]);
		});

		it("doesn't take the keys' highlight when they scroll the list under a mouse at rest", async () => {
			const { hover, press, highlighted } = await drawOpen({
				items: LINES,
				list: { maxHeight: 4 },
			});
			await hover("item Line 2");
			for (let i = 0; i < 6; i++) {
				await press("Down");
			}
			expect(highlighted()).toEqual(["Line 8"]);
		});
	});

	describe("a click", () => {
		it("runs the item's handler once, closes the menu and gives focus back", async () => {
			const { log, click, listed, focused } = await drawOpen();
			await click("item Cut");
			expect(log).toEqual(["Cut", "false:item-press"]);
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
		});

		it("leaves the menu open with `closeOnClick={false}`, and the arrows go on from there", async () => {
			const { log, click, press, focused, highlighted } = await drawOpen({
				root: { highlightItemOnHover: false },
				items: itemsWith({ closeOnClick: false }),
			});
			await click("item Cut");
			expect(log).toEqual(["Cut"]);
			expect(focused()).toBe("item Cut");
			await press("Down");
			expect(highlighted()).toEqual(["Paste"]);
		});

		it("leaves the menu open once the item's own handler prevents it", async () => {
			const { log, click, listed } = await drawOpen({
				items: itemsWith({
					onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler(),
				}),
			});
			await click("item Cut");
			expect(log).toEqual(["Cut"]);
			expect(listed()).not.toBeNull();
		});

		it("with the right button presses nothing and leaves the menu open", async () => {
			const { log, act, mouse, boxOf, listed } = await drawOpen();
			const [x, y] = boxOf("item Cut");
			await act(() => mouse.click(x, y, MouseButtons.RIGHT));
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("on a disabled item runs no handler and leaves the menu open", async () => {
			const { log, click, hover, highlighted, listed } = await drawOpen({
				items: itemsWith({ disabled: true }),
			});
			await hover("item Cut");
			expect(highlighted()).toEqual(["Cut"]);
			await click("item Cut");
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});

		it("that is dragged onto another item only highlights that one", async () => {
			const { log, hold, hover, letGo, wait, highlighted, listed } = await drawOpen();
			await hold("item Copy", 3);
			await hover("item Cut", 3);
			expect(highlighted()).toEqual(["Cut"]);
			await wait();
			await letGo("item Cut", 3);
			expect(log).toEqual([]);
			expect(listed()).not.toBeNull();
		});

		it("that ends beside the item it began on presses nothing", async () => {
			const { log, hold, hover, letGo, listed } = await drawOpen();
			await hold("item Copy");
			await hover("page", 30);
			await letGo("page", 30);
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});
	});

	describe("a button in an item", () => {
		it("hears its click before the item does", async () => {
			const { log, click } = await drawOpen({ removable: true });
			await click("remove Cut");
			expect(log).toEqual(["remove Cut", "Cut", "false:item-press"]);
		});

		it("also hears one during which the mouse moves in it", async () => {
			const { log, hold, hover, letGo } = await drawOpen({ removable: true });
			await hold("remove Cut", 0);
			await hover("remove Cut", 1);
			await letGo("remove Cut", 1);
			expect(log).toEqual(["remove Cut", "Cut", "false:item-press"]);
		});

		it("isn't pressed by a press that is dragged from it to another item", async () => {
			const { log, hold, hover, letGo } = await drawOpen({ removable: true });
			await hold("remove Copy");
			await hover("remove Cut");
			await letGo("remove Cut");
			expect(log).toEqual([]);
		});

		it.each(["Enter", "Space"] as const)("hears %s before the item does", async (key) => {
			for (const filter of [undefined, {}]) {
				const { log, focus, press, listed } = await drawOpen({ removable: true, filter });
				await focus("remove Cut");
				await press(key);
				expect(log).toEqual(["remove Cut", "Cut", "false:item-press"]);
				expect(listed()).toBeNull();
			}
		});

		it.each([
			{
				way: "stopPropagation",
				onRemove: (event: SohedraEvent<PressEvent>) => event.stopPropagation(),
			},
			{
				way: "preventSohedraHandler",
				onRemove: (event: SohedraEvent<PressEvent>) => event.preventSohedraHandler(),
			},
		])("can keep a click or a key from the item with $way", async ({ onRemove }) => {
			const { log, click, focus, press, listed } = await drawOpen({ removable: true, onRemove });
			await click("remove Cut");
			await focus("remove Cut");
			await press("Enter");
			expect(log).toEqual(["remove Cut", "remove Cut"]);
			expect(listed()).not.toBeNull();
		});

		it("presses no disabled item with a key", async () => {
			const { log, focus, press, listed } = await drawOpen({
				removable: true,
				items: itemsWith({ disabled: true }),
			});
			await focus("remove Cut");
			await press("Enter");
			expect(log).toEqual(["remove Cut"]);
			expect(listed()).not.toBeNull();
		});
	});

	it("leaves a click to another control in the popup, and the menu open", async () => {
		const { log, click, listed, focused } = await drawOpen({ popupButton: true });
		await click("undo");
		expect(log).toEqual(["undo"]);
		expect(listed()).not.toBeNull();
		expect(focused()).toBe("undo");
	});

	it("leaves the mouse to a slider in it that is dragged off the item", async () => {
		const { act, mouse, boxOf, linesOf } = await drawScreen(MenuWithSlider, {});
		const [x, y] = boxOf("control");
		await act(() => mouse.pressDown(x, y));
		await act(() => mouse.moveTo(x + 3, y + 1));
		await act(() => mouse.moveTo(x + 5, y + 1));
		expect(linesOf("value")).toEqual(["50"]);
	});

	describe("a press on the trigger, held", () => {
		/** The app, the main button down on its trigger. */
		async function drawHeld(props: AppProps = {}) {
			const menu = await drawMenu(props);
			await menu.hold("trigger", 3);
			return menu;
		}

		it("and released on an item presses it once, as a click does", async () => {
			const { log, hover, wait, letGo, highlighted, listed, focused } = await drawHeld();
			await hover("item Copy", 3);
			await hover("item Cut", 3);
			expect(highlighted()).toEqual(["Cut"]);
			await wait();
			await letGo("item Cut", 3);
			expect(log).toEqual(["true:trigger-press", "Cut", "false:item-press"]);
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
		});

		it("and released on an item within a moment leaves the menu open", async () => {
			const { log, hover, letGo, listed } = await drawHeld();
			await hover("item Cut", 3);
			await letGo("item Cut", 3);
			expect(log).toEqual(["true:trigger-press"]);
			expect(listed()).not.toBeNull();
		});

		it("and released on an item that leaves the menu open puts focus there", async () => {
			const { log, hover, wait, letGo, press, focused } = await drawHeld({
				root: { highlightItemOnHover: false },
				items: itemsWith({ closeOnClick: false }),
			});
			await hover("item Cut", 3);
			await wait();
			await letGo("item Cut", 3);
			expect(log).toEqual(["true:trigger-press", "Cut"]);
			expect(focused()).toBe("item Cut");
			await press("Down");
			expect(focused()).toBe("item Paste");
		});

		it.each([
			{ name: "a disabled item", id: "item Paste" },
			{ name: "a submenu's trigger", id: "item Share" },
			{ name: "another control in the popup", id: "undo" },
			{ name: "the trigger", id: "trigger" },
		])("and released on $name presses nothing and leaves the menu open", async ({ id }) => {
			const { log, hover, wait, letGo, listed } = await drawHeld({
				popupButton: true,
				items: [
					{ label: "Copy" },
					{ label: "Paste", props: { disabled: true } },
					{ label: "Share", items: [{ label: "Mail" }], props: { openOnHover: false } },
				],
			});
			await hover("item Copy", 3);
			await hover(id, 3);
			await wait();
			await letGo(id, 3);
			expect(log).toEqual(["true:trigger-press"]);
			expect(listed()).not.toBeNull();
		});

		it("doesn't choose an item that another button is clicked on meanwhile", async () => {
			const { log, act, mouse, hover, wait, boxOf, listed } = await drawHeld();
			await hover("item Cut", 3);
			await wait();
			const [x, y] = boxOf("item Cut");
			await act(() => mouse.click(x + 3, y, MouseButtons.RIGHT));
			expect(log).toEqual(["true:trigger-press"]);
			expect(listed()).not.toBeNull();
		});

		it("and released outside takes the opening back", async () => {
			const { log, hover, letGo, listed } = await drawHeld();
			await hover("page", 35);
			await letGo("page", 35);
			expect(log).toEqual(["true:trigger-press", "false:cancel-open"]);
			expect(listed()).toBeNull();
		});

		it("and released outside after Escape closed the menu changes nothing any more", async () => {
			const { log, press, hover, letGo } = await drawHeld();
			await press("Escape");
			await hover("page", 35);
			await letGo("page", 35);
			expect(log).toEqual(["true:trigger-press", "false:escape-key"]);
		});

		it("chooses nothing in a menu that Escape closed and a key opened again meanwhile", async () => {
			const { log, press, wait, hover, letGo } = await drawHeld();
			await wait();
			await press("Escape");
			await press("Enter");
			log.length = 0;
			await hover("item Cut", 3);
			await letGo("item Cut", 3);
			expect(log).toEqual([]);
		});

		it("and released on an item whose own handler prevents it leaves the menu open", async () => {
			const { log, hover, wait, letGo, listed } = await drawHeld({
				items: itemsWith({
					onPress: (event: SohedraEvent<object>) => event.preventSohedraHandler(),
				}),
			});
			await hover("item Cut", 3);
			await wait();
			await letGo("item Cut", 3);
			expect(log).toEqual(["true:trigger-press", "Cut"]);
			expect(listed()).not.toBeNull();
		});

		it("opens a submenu it rests on, and presses the item in there it is released on", async () => {
			const { log, hover, wait, letGo, listed } = await drawHeld({
				items: [{ label: "Copy" }, { label: "Share", items: [{ label: "Mail" }] }],
			});
			await hover("item Copy", 3);
			await hover("item Share", 3);
			await wait();
			expect(listed("popup Share")).not.toBeNull();
			await hover("item Mail");
			await letGo("item Mail");
			expect(log).toEqual([
				"true:trigger-press",
				"Share:true:trigger-hover",
				"Mail",
				"false:item-press",
				"Share:false:item-press",
			]);
			expect(listed()).toBeNull();
		});

		it("closes that submenu once it rests on another item, also without the highlight", async () => {
			const { hover, wait, listed } = await drawHeld({
				root: { highlightItemOnHover: false },
				items: [{ label: "Share", items: [{ label: "Mail" }] }, { label: "Copy" }],
			});
			await hover("item Share", 3);
			await wait();
			expect(listed("popup Share")).not.toBeNull();
			await hover("item Copy", 0);
			await wait();
			expect(listed("popup Share")).toBeNull();
		});

		it("closes a submenu it was dragged into and out of, in a menu that filters", async () => {
			const { hover, wait, letGo, press, listed, focused, highlighted } = await drawHeld({
				filter: {},
				items: [
					{ label: "Share", items: [{ label: "Mail" }] },
					{ label: "Tick", kind: "checkbox" },
					{ label: "Tock", kind: "checkbox" },
					{ label: "Zed" },
				],
			});
			await hover("item Share", 3);
			await wait();
			await hover("item Mail");
			expect(highlighted("popup Share")).toEqual(["Mail"]);
			await hover("item Tick", 0);
			await hover("item Tock", 3);
			await wait(600);
			expect(listed("popup Share")).toBeNull();
			await letGo("item Tock", 3);
			expect(focused()).toBe("input");
			await press("Down");
			expect(highlighted()).toEqual(["Zed"]);
		});

		it("leaves both open when it is released on nothing of that submenu to press", async () => {
			const { log, hover, wait, letGo, listed } = await drawHeld({
				items: [{ label: "Share", items: [{ label: "Mail", props: { disabled: true } }] }],
			});
			await hover("item Share", 3);
			await wait();
			await hover("item Mail");
			await letGo("item Mail");
			expect(listed()).not.toBeNull();
			expect(listed("popup Share")).not.toBeNull();
			expect(log).toEqual(["true:trigger-press", "Share:true:trigger-hover"]);
		});

		it("keeps that submenu while it is dragged to it across other items", async () => {
			const { log, hover, wait, letGo, listed } = await drawHeld({
				items: [
					{ label: "Share", items: [{ label: "Mail" }, { label: "Chat" }, { label: "Print" }] },
					{ label: "Copy" },
					{ label: "Cut" },
				],
			});
			await hover("item Share", 3);
			await wait();
			await hover("item Copy", 7);
			await hover("item Print", 0);
			await wait();
			expect(listed("popup Share")).not.toBeNull();
			await letGo("item Print", 0);
			expect(log).toContain("Print");
		});

		it("no longer presses an item once it has ended", async () => {
			const { log, wait, letGo, hold, hover } = await drawHeld();
			await wait();
			await letGo("trigger", 3);
			await hold("item Copy");
			await hover("item Cut");
			await letGo("item Cut");
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("and released where the popup opened over the trigger presses the item there", async () => {
			const covering = { positioner: { sideOffset: -4 } };
			const held = await drawHeld(covering);
			await held.wait();
			await held.letGo("trigger", 3);
			expect(held.log).toEqual(["true:trigger-press", "Copy", "false:item-press"]);
			const quick = await drawMenu(covering);
			await quick.click("trigger", 3);
			expect(quick.log).toEqual(["true:trigger-press"]);
		});
	});
});
