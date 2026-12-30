import { elementOf } from "@sohedra/svelte-opentui";
import { describe, expect, it, vi } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuOpensPopup from "./fixtures/menu-opens-popup.svelte";

describe("Menu.Popup", () => {
	it("has focus itself after a click that opened it, and highlights nothing", async () => {
		const { openByMouse, focused, highlighted } = await drawMenu();
		await openByMouse();
		expect(focused()).toBe("popup");
		expect(highlighted()).toEqual([]);
	});

	it("gives focus to a control above its items after a click", async () => {
		const { openByMouse, focused } = await drawMenu({ popupButton: true });
		await openByMouse();
		expect(focused()).toBe("undo");
	});

	it("gives focus to its first item after a key, also past a control above that", async () => {
		const { openByKey, focused } = await drawMenu({ popupButton: true });
		await openByKey();
		expect(focused()).toBe("item Copy");
	});

	it("opened by the app takes focus, and gives it back to what had it", async () => {
		const { app, act, focus, press, focused } = await drawMenu({ open: false });
		await focus("before");
		await act(() => app.setOpen(true));
		expect(focused()).toBe("popup");
		await press("Escape");
		expect(focused()).toBe("before");
	});

	describe("finalFocus", () => {
		it("takes the element that gets focus once it closed", async () => {
			const { find, props, openByMouse, click, focused } = await drawMenu();
			props.popup = { finalFocus: elementOf(find("after")!) };
			await openByMouse();
			await click("item Copy");
			expect(focused()).toBe("after");
		});

		it.each([
			{ name: "an element", gives: "after", to: "after" },
			{ name: "true", gives: true, to: "trigger" },
			{ name: "null", gives: null, to: "trigger" },
		])("as a function that returns $name is called once", async ({ gives, to }) => {
			const menu = await drawMenu();
			const finalFocus = vi.fn(() =>
				typeof gives === "string" ? elementOf(menu.find(gives)!) : gives,
			);
			menu.props.popup = { finalFocus };
			await menu.openByMouse();
			await menu.click("item Copy");
			expect(menu.focused()).toBe(to);
			expect(finalFocus).toHaveBeenCalledTimes(1);
		});

		it("as `false` gives the trigger no focus", async () => {
			const { openByMouse, click, listed, focused } = await drawMenu({
				popup: { finalFocus: false },
			});
			await openByMouse();
			await click("item Copy");
			expect(listed()).toBeNull();
			expect(focused()).toBeNull();
		});

		it("as a function is told whether the mouse or a key closed it", async () => {
			const told: string[] = [];
			const menu = await drawMenu({
				popup: { finalFocus: (by) => (told.push(by), true) },
			});
			await menu.openByMouse();
			await menu.click("item Copy");
			await menu.openByKey();
			await menu.press("Enter");
			await menu.openByKey();
			await menu.press("Escape");
			await menu.hold("trigger", 3);
			await menu.hover("item Cut", 3);
			await menu.wait();
			await menu.letGo("item Cut", 3);
			expect(told).toEqual(["mouse", "keyboard", "keyboard", "mouse"]);
		});
	});

	it("leaves focus where an item's own handler moved it, as the press closes the menu", async () => {
		const menu = await drawMenu({
			items: [{ label: "Find", props: { onPress: () => menu.find("after")!.focus() } }],
		});
		await menu.openByMouse();
		await menu.click("item Find");
		expect(menu.listed()).toBeNull();
		expect(menu.focused()).toBe("after");
	});

	it.each([
		{ name: "a plain submenu", filter: undefined, inside: "item Small" },
		{ name: "one that filters", filter: {}, inside: "input Size" },
	])(
		"leaves focus where the app moved it as $name of a menu that filters closes",
		async (submenu) => {
			const menu = await drawMenu({
				filter: {},
				popupButton: true,
				items: [
					{
						label: "Size",
						filter: submenu.filter,
						items: [{ label: "Small" }],
						root: { onOpenChange: (open) => !open && menu.find("undo")!.focus() },
					},
				],
			});
			await menu.openByKey();
			await menu.press("Right");
			expect(menu.focused()).toBe(submenu.inside);
			await menu.press("Escape");
			expect(menu.focused()).toBe("undo");
		},
	);

	it("gives focus to a submenu's own `finalFocus` in a menu that filters, wherever it was moved", async () => {
		const menu = await drawMenu({
			filter: {},
			popupButton: true,
			items: [
				{
					label: "Size",
					items: [{ label: "Small" }],
					root: { onOpenChange: (open) => !open && menu.find("undo")!.focus() },
					popup: { finalFocus: () => elementOf(menu.find("after")!) },
				},
			],
		});
		await menu.openByKey();
		await menu.press("Right");
		await menu.press("Escape");
		expect(menu.focused()).toBe("after");
	});

	it("highlights nothing while the app gives focus back to the trigger, and stays open", async () => {
		const { openByKey, focus, listed, highlighted } = await drawMenu({ root: { modal: false } });
		await openByKey();
		await focus("trigger");
		expect(listed()).not.toBeNull();
		expect(highlighted()).toEqual([]);
	});

	describe.each(["dialog", "alert dialog", "popover"] as const)("and a %s", (kind) => {
		it("that one of its items opened: closes itself, and has the trigger get focus after both", async () => {
			const { click, press, linesOf, find, focused } = await drawScreen(MenuOpensPopup, { kind });
			await click("trigger");
			await click("item Rename");
			expect(find("popup")).toBeUndefined();
			expect(linesOf("panel")).toEqual(["Done"]);
			expect(focused()).toBe("done");
			await press("Escape");
			expect(linesOf("panel")).toBeNull();
			expect(focused()).toBe("trigger");
		});

		it("that is in it stays open with it, and closes before it on Escape", async () => {
			const { log, click, press, linesOf, find, focused } = await drawScreen(MenuOpensPopup, {
				kind,
				isInside: true,
			});
			await click("trigger");
			await click("item Rename");
			expect(linesOf("panel")).toEqual(["Done"]);
			expect(find("popup")).toBeDefined();
			log.length = 0;
			await press("Escape");
			expect(linesOf("panel")).toBeNull();
			expect(find("popup")).toBeDefined();
			expect(focused()).toBe("item Rename");
			await press("Escape");
			expect(find("popup")).toBeUndefined();
			expect(log).toEqual(["panel:false:escape-key", "menu:false:escape-key"]);
		});

		it("that is in an item closes with a key on its own button, which doesn't press the item", async () => {
			const { log, click, press, linesOf } = await drawScreen(MenuOpensPopup, {
				kind,
				isInside: true,
				isInItem: true,
			});
			await click("trigger");
			await click("item Rename");
			expect(linesOf("panel")).toEqual(["Done"]);
			log.length = 0;
			await press("Enter");
			expect(linesOf("panel")).toBeNull();
			expect(log).toEqual(["panel:false:close-press"]);
		});

		it("that is in it keeps the arrows, letters and the mouse to itself", async () => {
			const { log, click, press, type, hover, find, focused } = await drawScreen(MenuOpensPopup, {
				kind,
				isInside: true,
			});
			await click("trigger");
			await click("item Rename");
			log.length = 0;
			await press("Down");
			await type("d");
			await press("Left");
			expect(focused()).toBe("done");
			await hover("panel");
			expect(focused()).toBe("done");
			expect(find("popup")).toBeDefined();
			expect(log).toEqual([]);
		});
	});
});
