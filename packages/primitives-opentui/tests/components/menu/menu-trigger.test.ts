import type { KeyEvent, MouseEvent } from "@opentui/core";
import { MouseButtons } from "@opentui/core/testing";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, onTestFinished } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuInToolbar from "./fixtures/menu-in-toolbar.svelte";
import MenuWithButton from "./fixtures/menu-with-button.svelte";

describe("Menu.Trigger", () => {
	it("opens the menu as the mouse button goes down, and says so", async () => {
		const { log, hold, letGo, names, linesOf } = await drawMenu();
		expect(linesOf("trigger")).toEqual(["Edit ▼"]);
		await hold("trigger", 3);
		expect(names()).toEqual(["Copy", "Cut", "Paste"]);
		expect(linesOf("trigger")).toEqual(["Edit ▲"]);
		await letGo("trigger", 3);
		expect(log).toEqual(["true:trigger-press"]);
	});

	it("closes the menu on another click with `modal={false}`", async () => {
		const { log, click, listed, focused } = await drawMenu({ root: { modal: false } });
		await click("trigger");
		await click("trigger");
		expect(listed()).toBeNull();
		expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
		expect(focused()).toBe("trigger");
	});

	it("opens and closes on each of many quick clicks", async () => {
		const { log, click } = await drawMenu({ root: { modal: false } });
		for (let i = 0; i < 4; i++) {
			await click("trigger");
		}
		expect(log.map((entry) => entry.split(":")[0])).toEqual(["true", "false", "true", "false"]);
	});

	it("closes the menu once with a press on it that is released elsewhere", async () => {
		const { log, openByMouse, hold, hover, letGo } = await drawMenu({ root: { modal: false } });
		await openByMouse();
		await hold("trigger", 3);
		await hover("page", 35);
		await letGo("page", 35);
		expect(log).toEqual(["false:trigger-press"]);
	});

	it("gets focus back after a click also where a press moves no focus by itself", async () => {
		const { focus, click, press, focused } = await drawMenu({}, { autoFocus: false });
		await focus("before");
		await click("trigger");
		await press("Escape");
		expect(focused()).toBe("trigger");
	});

	it("makes Node.js warn of no leak, however often it is pressed", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const { click } = await drawMenu({ root: { modal: false } });
		for (let i = 0; i < 12; i++) {
			await click("trigger", 3);
		}
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});

	it("does nothing for the right button", async () => {
		const { act, mouse, boxOf, listed } = await drawMenu();
		const [x, y] = boxOf("trigger");
		await act(() => mouse.click(x + 2, y + 1, MouseButtons.RIGHT));
		expect(listed()).toBeNull();
	});

	it.each([
		{ key: "Enter", item: "item Copy", why: "trigger-press" },
		{ key: "Space", item: "item Copy", why: "trigger-press" },
		{ key: "Down", item: "item Copy", why: "list-navigation" },
		{ key: "Up", item: "item Paste", why: "list-navigation" },
	] as const)("opens on $key with focus on $item", async ({ key, item, why }) => {
		const { log, focus, press, focused, highlighted } = await drawMenu();
		await focus("trigger");
		await press(key);
		expect(focused()).toBe(item);
		expect(highlighted()).toEqual([item.replace("item ", "")]);
		expect(log).toEqual([`true:${why}`]);
	});

	it("opens on Enter held down, which presses no item", async () => {
		const { log, focus, send, focused } = await drawMenu();
		await focus("trigger");
		// The kitty protocol tells a repeat (`:2`) from a press (`:1`).
		for (const kind of [1, 2, 2, 2]) {
			await send(`\x1b[13;1:${kind}u`);
		}
		expect(log).toEqual(["true:trigger-press"]);
		expect(focused()).toBe("item Copy");
	});

	it("opens on the other Enter keys too", async () => {
		const { focus, send, focused } = await drawMenu();
		await focus("trigger");
		await send("\n");
		expect(focused()).toBe("item Copy");
	});

	it("opens on a key past disabled items, and on the popup when it has none", async () => {
		const { focus, press, focused } = await drawMenu({
			items: [{ label: "Copy", props: { disabled: true } }, { label: "Cut" }],
		});
		await focus("trigger");
		await press("Down");
		expect(focused()).toBe("item Cut");
		const empty = await drawMenu({ items: [] });
		await empty.focus("trigger");
		await empty.press("Down");
		expect(empty.focused()).toBe("popup");
	});

	it("finds an item by a name typed on it while its menu is open", async () => {
		const { openByMouse, focus, type, focused } = await drawMenu({ root: { modal: false } });
		await openByMouse();
		await focus("trigger");
		await type("p");
		expect(focused()).toBe("item Paste");
	});

	it("doesn't open on another key", async () => {
		const { focus, press, listed } = await drawMenu();
		await focus("trigger");
		for (const key of ["Left", "Right", "Home", "End"] as const) {
			await press(key);
		}
		expect(listed()).toBeNull();
	});

	it.each([
		{ name: "its own", props: { trigger: { disabled: true } } },
		{ name: "its menu's", props: { root: { disabled: true } } },
	])("does nothing and takes no focus with $name `disabled`", async ({ props }) => {
		const { log, click, hold, letGo, hover, press, act, find, focused, listed } = await drawMenu({
			...props,
			trigger: { ...props.trigger, openOnHover: true, delay: 0 },
		});
		await hover("trigger");
		await click("trigger");
		await hold("trigger");
		await hover("page", 35);
		await letGo("page", 35);
		await act(() => find("trigger")!.focus());
		expect(focused()).not.toBe("trigger");
		await press("Enter");
		await press("Down");
		expect(listed()).toBeNull();
		expect(log).toEqual([]);
	});

	it("opens once the app enables it again", async () => {
		const { props, act, click, listed } = await drawMenu({ trigger: { disabled: true } });
		await click("trigger");
		props.trigger = {};
		await act();
		await click("trigger");
		expect(listed()).not.toBeNull();
	});

	describe("the app's own handler", () => {
		it("of a press is called once for a click and for a key", async () => {
			const pressed: string[] = [];
			const { click, press } = await drawMenu({
				trigger: {
					onPress: (event: KeyEvent | MouseEvent) =>
						void pressed.push("name" in event ? event.name : event.type),
				},
			});
			await click("trigger");
			await press("Escape");
			await press("Enter");
			expect(pressed).toEqual(["up", "return"]);
		});

		it("keeps the menu closed for the mouse in `onMouseDown`, and for a key in `onPress`", async () => {
			const prevent = (event: SohedraEvent<object>) => event.preventSohedraHandler();
			const mouse = await drawMenu({ trigger: { onMouseDown: prevent } });
			await mouse.click("trigger");
			expect(mouse.listed()).toBeNull();
			const key = await drawMenu({ trigger: { onPress: prevent } });
			await key.focus("trigger");
			await key.press("Enter");
			expect(key.listed()).toBeNull();
		});
	});

	it("takes the opening back outside also for a press on a mark that the opening replaced", async () => {
		const { log, act, mouse, boxOf } = await drawScreen(MenuWithButton, {});
		const [x, y] = boxOf("trigger");
		await act(() => mouse.pressDown(x, y));
		await act(() => mouse.moveTo(35, 15));
		await act(() => mouse.release(35, 15));
		expect(log).toEqual(["true:trigger-press", "false:cancel-open"]);
	});

	describe("a button in it", () => {
		it("hears its click, as the trigger does", async () => {
			const { log, click } = await drawScreen(MenuWithButton, {});
			await click("reset");
			expect(log).toEqual(["true:trigger-press", "reset"]);
		});

		it("isn't pressed by a press that is dragged from it to an item, which is", async () => {
			const { log, act, mouse, boxOf } = await drawScreen(MenuWithButton, {});
			const [x, y] = boxOf("reset");
			await act(() => mouse.pressDown(x + 1, y));
			await act(() => mouse.moveTo(...(boxOf("item New").slice(0, 2) as [number, number])));
			await act(() => new Promise((resolve) => setTimeout(resolve, 250)));
			await act(() => mouse.release(...(boxOf("item New").slice(0, 2) as [number, number])));
			expect(log).toEqual(["true:trigger-press", "New", "false:item-press"]);
		});

		it("is pressed by a key alone, and the menu stays closed", async () => {
			const { log, focus, press } = await drawScreen(MenuWithButton, {});
			await focus("reset");
			await press("Enter");
			await press("Down");
			expect(log).toEqual(["reset"]);
		});
	});

	describe("as a toolbar's button", () => {
		it("opens, and the keys of its popup leave the toolbar where it is", async () => {
			const { press, focus, focused } = await drawScreen(MenuInToolbar, {});
			await focus("bold");
			await press("Right");
			expect(focused()).toBe("trigger");
			await press("Enter");
			expect(focused()).toBe("item Left");
			await press("End");
			expect(focused()).toBe("item Right");
			await press("Right");
			expect(focused()).toBe("item Right");
			await press("Escape");
			expect(focused()).toBe("trigger");
			await press("Right");
			expect(focused()).toBe("link");
		});

		it("can still have focus while it is disabled, and doesn't open", async () => {
			const { press, focus, click, find, focused } = await drawScreen(MenuInToolbar, {
				disabled: true,
			});
			await focus("bold");
			await press("Right");
			expect(focused()).toBe("trigger");
			await press("Enter");
			await press("Down");
			await click("trigger");
			expect(find("popup")).toBeUndefined();
		});
	});
});
