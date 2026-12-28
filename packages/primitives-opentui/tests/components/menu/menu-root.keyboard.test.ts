import type { KeyEvent } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import { drawScreen, type KeyName } from "../../kit/kit-screen.svelte.js";
import type { AppItem } from "./fixtures/menu-app.svelte";
import MenuWithControls from "./fixtures/menu-with-controls.svelte";

const LINES = Array.from({ length: 30 }, (_, index) => ({ label: `Line ${index}` }));
const named = (...labels: string[]): AppItem[] => labels.map((label) => ({ label }));

/** The app with its menu opened by Enter, which highlights the first item. */
async function drawOpen(props: AppProps = {}) {
	const menu = await drawMenu(props);
	await menu.openByKey();
	return menu;
}

describe("Menu.Root", () => {
	describe("an arrow", () => {
		it("moves the highlight and the focus by one item", async () => {
			const { press, highlighted, focused } = await drawOpen();
			await press("Down");
			expect(highlighted()).toEqual(["Cut"]);
			expect(focused()).toBe("item Cut");
			await press("Up");
			expect(highlighted()).toEqual(["Copy"]);
			expect(focused()).toBe("item Copy");
		});

		it("goes around at the first and at the last item", async () => {
			const { press, focused } = await drawOpen();
			await press("Up");
			expect(focused()).toBe("item Paste");
			await press("Down");
			expect(focused()).toBe("item Copy");
		});

		it("stops there with `loopFocus={false}`", async () => {
			const { press, focused } = await drawOpen({ root: { loopFocus: false } });
			await press("Up");
			expect(focused()).toBe("item Copy");
			await press("End");
			await press("Down");
			expect(focused()).toBe("item Paste");
		});

		it("after a click enters the list at the end it comes from", async () => {
			for (const [key, item] of [
				["Down", "item Copy"],
				["Up", "item Paste"],
			] as const) {
				const { openByMouse, press, focused } = await drawMenu();
				await openByMouse();
				expect(focused()).toBe("popup");
				await press(key);
				expect(focused()).toBe(item);
			}
		});

		it("reaches a disabled item, and passes labels and lines", async () => {
			const { press, focused } = await drawOpen({
				items: [
					{ label: "Edit", kind: "group", items: named("Copy", "Cut") },
					{ label: "line", kind: "line" },
					{ label: "Paste", props: { disabled: true } },
				],
			});
			await press("Down");
			await press("Down");
			expect(focused()).toBe("item Paste");
		});

		it("on another control in the popup goes back to the items, at the end it comes from", async () => {
			const { focus, press, focused } = await drawOpen({ popupButton: true });
			await focus("undo");
			await press("Down");
			expect(focused()).toBe("item Copy");
			await focus("undo");
			await press("Up");
			expect(focused()).toBe("item Paste");
		});

		it("across the list does nothing", async () => {
			const { log, press, focused, listed } = await drawOpen();
			await press("Right");
			await press("Left");
			expect(focused()).toBe("item Copy");
			expect(listed()).not.toBeNull();
			expect(log).toEqual([]);
		});
	});

	describe("with `orientation` horizontal", () => {
		const sideways = {
			root: { orientation: "horizontal" },
			popup: { flexDirection: "row" },
		} as const;

		it("moves with the arrows to the sides, and not with the others", async () => {
			const { press, focused } = await drawOpen(sideways);
			await press("Right");
			expect(focused()).toBe("item Cut");
			await press("Down");
			expect(focused()).toBe("item Cut");
			await press("Left");
			expect(focused()).toBe("item Copy");
		});

		it("moves the other way right to left", async () => {
			const { press, focused } = await drawOpen({ ...sideways, direction: "rtl" });
			await press("Left");
			expect(focused()).toBe("item Cut");
			await press("Right");
			expect(focused()).toBe("item Copy");
		});

		it("opens with the arrows to the sides", async () => {
			const { focus, press, focused, listed } = await drawMenu(sideways);
			await focus("trigger");
			await press("Down");
			expect(listed()).toBeNull();
			await press("Right");
			expect(focused()).toBe("item Copy");
		});
	});

	describe("Home and End", () => {
		it("go to the first and the last item, disabled ones too", async () => {
			const [copy, cut, paste] = named("Copy", "Cut", "Paste");
			const { press, focused } = await drawOpen({
				items: [
					{ ...copy!, props: { disabled: true } },
					cut!,
					{ ...paste!, props: { disabled: true } },
				],
			});
			expect(focused()).toBe("item Cut");
			await press("End");
			expect(focused()).toBe("item Paste");
			await press("Home");
			expect(focused()).toBe("item Copy");
		});
	});

	describe("on another control in the popup", () => {
		it("a letter goes to the item it names", async () => {
			const { focus, type, focused } = await drawOpen({ popupButton: true });
			await focus("undo");
			await type("p");
			expect(focused()).toBe("item Paste");
		});

		it.each(["Enter", "Space"] as const)("%s presses that control alone, once", async (key) => {
			const { log, focus, press, focused } = await drawOpen({ popupButton: true });
			await focus("undo");
			await press(key);
			expect(focused()).toBe("undo");
			expect(log).toEqual(["undo"]);
		});

		it("Shift+Tab closes the menu and returns focus to the trigger", async () => {
			const { log, focus, press, focused } = await drawOpen({ popupButton: true });
			await focus("undo");
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["false:focus-out"]);
		});
	});

	it("leaves an arrow to a control in the popup that uses it", async () => {
		const { click, focus, press, focused, textIn } = await drawScreen(MenuWithControls, {});
		await click("trigger");
		await focus("new");
		await press("Down");
		expect(focused()).toBe("old");
		await focus("amount");
		await press("Up");
		expect(textIn("amount")).toBe("6");
		expect(focused()).toBe("amount");
	});

	it("leaves a letter to a select in the popup that chooses by it", async () => {
		const heard: string[] = [];
		const { act, click, focus, type, focused, linesOf } = await drawScreen(MenuWithControls, {
			popup: { onKeyDown: (event) => void heard.push(event.name) },
		});
		await click("trigger");
		await focus("unit");
		// A closed select mounts its items a moment after it has focus.
		await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
		await type("n");
		expect(linesOf("unit")).toEqual(["nano"]);
		expect(focused()).toBe("unit");
		expect(heard).toEqual(["n"]);
	});

	it("stays open for the Escape that closes a select in the popup", async () => {
		const { click, focus, press, focused, linesOf } = await drawScreen(MenuWithControls, {});
		await click("trigger");
		await focus("unit");
		await press("Down");
		expect(linesOf("units")).toEqual(["nano"]);
		await press("Escape");
		expect(linesOf("units")).toBeNull();
		expect(focused()).toBe("unit");
		await press("Escape");
		expect(focused()).toBe("trigger");
	});

	it("takes a letter from a select in the popup that has no use for it", async () => {
		const { click, focus, type, focused } = await drawScreen(MenuWithControls, { multiple: true });
		await click("trigger");
		await focus("unit");
		await type("n");
		expect(focused()).toBe("item Name");
	});

	it("leaves what is typed to a text field in the popup, and takes its arrows and Shift+Tab", async () => {
		const { click, focus, press, type, focused, textIn } = await drawScreen(MenuWithControls, {});
		await click("trigger");
		await focus("name");
		await type("no sun");
		await press("Home");
		expect(textIn("name")).toBe("no sun");
		expect(focused()).toBe("name");
		await press("Down");
		expect(focused()).toBe("item Name");
		await focus("name");
		await press("Tab", { shift: true });
		expect(focused()).toBe("trigger");
	});

	it("that filters goes back through its controls with Shift+Tab, and closes from the field", async () => {
		const { click, focus, press, focused } = await drawScreen(MenuWithControls, {
			filterable: true,
		});
		await click("trigger");
		await focus("name");
		const back = async () => {
			await press("Tab", { shift: true });
			return focused();
		};
		expect(await back()).toMatch(/first|third/);
		await focus("first");
		expect(await back()).toBe("amount");
		expect(await back()).toMatch(/new|old/);
		await focus("new");
		expect(await back()).toBe("query");
		expect(await back()).toBe("trigger");
	});

	it.each([
		{ name: "a menu", filterable: false },
		{ name: "one that filters", filterable: true },
	])("leaves a code to a one-time code field in $name, and Enter", async ({ filterable }) => {
		const { log, click, focus, hover, press, type, focused, linesOf } = await drawScreen(
			MenuWithControls,
			{ filterable },
		);
		await click("trigger");
		await hover("item Until");
		await focus("first");
		await type("ns1");
		expect(linesOf("code")).toEqual(["ns1"]);
		expect(focused()).toBe("third");
		await type("-");
		await press("Enter");
		expect(focused()).toBe("third");
		expect(log).toEqual([]);
	});

	it.each(["Enter", "Space"] as const)(
		"presses the highlighted item once with %s, closes, and gives focus back",
		async (key) => {
			const { log, press, listed, focused } = await drawOpen();
			await press("Down");
			await press(key);
			expect(log).toEqual(["Cut", "false:item-press"]);
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
		},
	);

	it("presses nothing with Enter or Space on a disabled item, and stays open", async () => {
		const { log, press, focused, listed } = await drawOpen({
			items: [{ label: "Copy" }, { label: "Cut", props: { disabled: true } }],
		});
		await press("Down");
		expect(focused()).toBe("item Cut");
		await press("Enter");
		await press("Space");
		expect(listed()).not.toBeNull();
		expect(log).toEqual([]);
	});

	it("presses each time, however fast the keys come", async () => {
		const { log, press } = await drawOpen({ items: [{ label: "Wrap", kind: "checkbox" }] });
		for (let i = 0; i < 4; i++) {
			await press("Space");
		}
		expect(log.map((entry) => entry.split(":")[1])).toEqual(["true", "false", "true", "false"]);
	});

	it("follows keys that come all at once", async () => {
		const { log, send } = await drawOpen();
		await send("\u001b[B\u001b[B\r");
		expect(log).toEqual(["Paste", "false:item-press"]);
	});

	it("goes on correctly after the app took items away just after the opening", async () => {
		const { props, act, press, focused } = await drawOpen({
			items: named("Copy", "Cut", "Paste", "Delete", "Share"),
		});
		props.items = named("Copy", "Delete", "Share");
		await act();
		await press("Down");
		expect(focused()).toBe("item Delete");
		await press("Down");
		expect(focused()).toBe("item Share");
	});

	it("scrolls a long list only as far as the highlighted item needs, both ways", async () => {
		const { press, names, highlighted } = await drawOpen({
			items: LINES,
			list: { maxHeight: 5 },
		});
		for (let i = 0; i < 4; i++) {
			await press("Down");
		}
		expect(names()[0]).toBe("Line 0");
		await press("Down");
		expect(highlighted()).toEqual(["Line 5"]);
		expect(names()[0]).toBe("Line 1");
		await press("Home");
		expect(names()[0]).toBe("Line 0");
		await press("End");
		expect(highlighted()).toEqual(["Line 29"]);
	});

	describe("the app's own key handler", () => {
		type Heard = SohedraEvent<KeyEvent>;
		const prevents = { onKeyDown: (event: Heard) => event.preventSohedraHandler() };
		const preventsDefault = { onKeyDown: (event: Heard) => event.preventDefault() };
		const stops = { onKeyDown: (event: Heard) => event.stopPropagation() };
		/** The app opened on Copy, each item with `props`. */
		const drawWith = (props: AppItem["props"]) =>
			drawOpen({ items: named("Copy", "Cut", "Paste").map((item) => ({ ...item, props })) });

		it("runs before the menu moves on", async () => {
			const heard: string[] = [];
			const menu = await drawMenu({
				items: named("Copy", "Cut").map((item) => ({
					...item,
					props: { onKeyDown: () => void heard.push(`${item.label}:${menu.focused()}`) },
				})),
			});
			await menu.openByKey();
			await menu.press("Down");
			expect(heard).toEqual(["Copy:item Copy"]);
			expect(menu.focused()).toBe("item Cut");
		});

		it.each(["Down", "Space", "Enter"] as const)(
			"of an item keeps %s from the item and the list with `preventSohedraHandler`",
			async (key) => {
				const { log, press, focused } = await drawWith(prevents);
				await press(key);
				expect(focused()).toBe("item Copy");
				expect(log).toEqual([]);
			},
		);

		it("of an item keeps the keys from pressing it with `preventDefault`, not from moving on", async () => {
			const { log, press, type, focused } = await drawWith(preventsDefault);
			await press("Enter");
			await press("Space");
			expect(log).toEqual([]);
			await press("Down");
			expect(focused()).toBe("item Cut");
			await type("p");
			expect(focused()).toBe("item Paste");
		});

		it("of an item keeps the keys from the list with `stopPropagation`, not from pressing it", async () => {
			const { log, press, type, focused } = await drawWith(stops);
			await press("Down");
			await type("p");
			expect(focused()).toBe("item Copy");
			await press("Enter");
			expect(log).toEqual(["Copy", "false:item-press"]);
		});

		it("of the popup hears the keys of what is in it, once, and can keep them from the list", async () => {
			const heard: string[] = [];
			const { log, focus, press, type, focused } = await drawOpen({
				popupButton: true,
				popup: {
					onKeyDown(event: Heard) {
						heard.push(event.name);
						event.preventSohedraHandler();
					},
				},
			});
			await press("Down");
			await type("p");
			expect(focused()).toBe("item Copy");
			await focus("undo");
			await press("Down");
			expect(focused()).toBe("undo");
			await focus("popup");
			await press("Up");
			expect(focused()).toBe("popup");
			expect(heard).toEqual(["down", "p", "down", "up"]);
			await focus("item Copy");
			await press("Enter");
			expect(log).toEqual(["Copy", "false:item-press"]);
		});

		it.each<{ key: KeyName; focused: string; listed: boolean }>([
			{ key: "Down", focused: "trigger", listed: false },
			{ key: "Enter", focused: "trigger", listed: false },
		])("of the trigger keeps $key from opening the menu", async ({ key }) => {
			const { focus, press, listed, focused } = await drawMenu({ trigger: prevents });
			await focus("trigger");
			await press(key);
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
		});
	});

	describe("onItemHighlighted", () => {
		/** The app, with each highlight it was told of in `told`: the item's id, its label and why. */
		async function draw(props: AppProps = {}) {
			const told: [string | undefined, string | undefined, string, string | undefined][] = [];
			const menu = await drawMenu({
				...props,
				root: {
					onItemHighlighted: (item, { label, reason, event }) => {
						const by = event && "name" in event ? event.name : event?.type;
						told.push([item?.renderable?.id, label, reason, by]);
					},
				},
			});
			return { ...menu, told };
		}

		it("tells the item, its label, why, and the event, for each highlight and for none", async () => {
			const { told, focus, press, hover } = await draw();
			await focus("trigger");
			await press("Down");
			await press("Down");
			await hover("item Paste");
			await hover("page", 30);
			await press("Up");
			await press("Escape");
			expect(told).toEqual([
				["item Copy", "Copy", "none", undefined],
				["item Cut", "Cut", "keyboard", "down"],
				["item Paste", "Paste", "pointer", "move"],
				[undefined, undefined, "pointer", expect.anything()],
				["item Paste", "Paste", "keyboard", "up"],
				[undefined, undefined, "none", undefined],
			]);
		});

		it("tells of an item found by typing as of a key", async () => {
			const { told, openByKey, type } = await draw();
			await openByKey();
			told.length = 0;
			await type("p");
			expect(told).toEqual([["item Paste", "Paste", "keyboard", "p"]]);
		});

		it("tells of a submenu's trigger under the mouse, and gives an item's own `label`", async () => {
			const { told, openByMouse, hover } = await draw({
				items: [
					{ label: "Copy", props: { label: "Duplicate" } },
					{ label: "Share", items: named("Mail") },
				],
			});
			await openByMouse();
			await hover("item Copy");
			await hover("item Share");
			expect(told.map(([, label, reason]) => [label, reason])).toEqual([
				["Duplicate", "pointer"],
				["Share", "pointer"],
			]);
		});

		it("doesn't blame a key or the mouse when the items change under the highlight", async () => {
			const { told, props, act, openByKey, press } = await draw();
			await openByKey();
			await press("End");
			await press("End");
			told.length = 0;
			props.items = named("Copy", "Cut", "Find");
			await act();
			expect(told.map(([, label, reason]) => [label, reason])).toEqual([["Find", "none"]]);
		});
	});
});
