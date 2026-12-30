import { describe, expect, it } from "vitest";

import type { MenuRadioGroupChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import type { AppItem } from "./fixtures/menu-app.svelte";
import MenuBoundItems from "./fixtures/menu-bound-items.svelte";

const theme = (props: AppItem["props"] = {}, item: AppItem["props"] = {}): AppProps => ({
	items: [
		{
			label: "Theme",
			kind: "radio group",
			props,
			items: ["Light", "Dark"].map((label) => ({ label, kind: "radio", props: item })),
		},
		{ label: "Copy" },
	],
});

describe("Menu.RadioGroup", () => {
	it.each(["Enter", "Space", "a click"] as const)(
		"has the item chosen by %s ticked alone, and keeps the menu open",
		async (how) => {
			const { log, openByKey, press, click, ticked, listed } = await drawMenu(
				theme({ defaultValue: "Light" }),
			);
			await openByKey();
			expect(ticked()).toEqual(["Light"]);
			await press("Down");
			await (how === "a click" ? click("item Dark") : press(how));
			expect(ticked()).toEqual(["Dark"]);
			expect(log).toEqual(['Theme:"Dark":item-press']);
			expect(listed()).not.toBeNull();
		},
	);

	it("chooses the item a press that began on the trigger is released on", async () => {
		const { log, hold, hover, wait, letGo } = await drawMenu(theme());
		await hold("trigger", 3);
		await hover("item Dark", 3);
		await wait();
		await letGo("item Dark", 3);
		expect(log).toEqual(["true:trigger-press", 'Theme:"Dark":item-press']);
	});

	it("ticks no item before one is chosen, also not one whose value is `null`", async () => {
		const { openByMouse, click, ticked } = await drawMenu({
			items: [
				{
					label: "Theme",
					kind: "radio group",
					items: [{ label: "None", kind: "radio", props: { value: null } }],
				},
			],
		});
		await openByMouse();
		expect(ticked()).toEqual([]);
		await click("item None");
		expect(ticked()).toEqual(["None"]);
	});

	it("keeps the chosen item when that is pressed again", async () => {
		const { openByMouse, click, ticked } = await drawMenu(theme({ defaultValue: "Light" }));
		await openByMouse();
		await click("item Light");
		expect(ticked()).toEqual(["Light"]);
	});

	it("closes the menu for an item with `closeOnClick`", async () => {
		const { log, openByMouse, click, listed } = await drawMenu(theme({}, { closeOnClick: true }));
		await openByMouse();
		await click("item Dark");
		expect(listed()).toBeNull();
		expect(log).toEqual(['Theme:"Dark":item-press', "false:item-press"]);
	});

	it("keeps its value when the app cancels the change", async () => {
		const { openByMouse, click, ticked } = await drawMenu(
			theme({
				defaultValue: "Light",
				onValueChange: (_: unknown, details: MenuRadioGroupChangeEventDetails) => details.cancel(),
			}),
		);
		await openByMouse();
		await click("item Dark");
		expect(ticked()).toEqual(["Light"]);
	});

	it("keeps its value when the app keeps its own `value`", async () => {
		const { log, click, linesOf } = await drawScreen(MenuBoundItems, { keeps: true });
		await click("trigger");
		await click("item large");
		expect(linesOf("item small")).toEqual(["small on"]);
		expect(linesOf("item large")).toEqual(["large off"]);
		expect(log).toEqual(["large"]);
	});

	it("binds a value that is an object of the app's state", async () => {
		const { log, app, act, click, linesOf } = await drawScreen(MenuBoundItems, {});
		await click("trigger");
		expect(linesOf("item small")).toEqual(["small on"]);
		await click("item large");
		expect(linesOf("item small")).toEqual(["small off"]);
		expect(linesOf("item large")).toEqual(["large on"]);
		expect(app.held()).toEqual({ wrap: false, size: "large" });
		await act(() => app.setSize(0));
		expect(linesOf("item small")).toEqual(["small on"]);
		expect(log).toEqual(["large"]);
	});

	it.each([
		{ name: "the group's", props: theme({ disabled: true }) },
		{ name: "the item's", props: theme({}, { disabled: true }) },
	])("chooses nothing with $name `disabled`, though the arrows reach it", async ({ props }) => {
		const { log, openByMouse, press, click, ticked, focused } = await drawMenu(props);
		await openByMouse();
		await press("Down");
		expect(focused()).toBe("item Light");
		await press("Enter");
		await press("Space");
		await click("item Dark");
		expect(ticked()).toEqual([]);
		expect(log).toEqual([]);
	});
});

describe("Menu.Group", () => {
	it("shows its label above its items, which the arrows go through from group to group", async () => {
		const { openByKey, press, names, focused } = await drawMenu({
			items: [
				{ label: "Text", kind: "group", items: [{ label: "Copy" }] },
				{ label: "File", kind: "group", items: [{ label: "Save" }] },
			],
		});
		await openByKey();
		expect(names()).toEqual(["Text", "Copy", "File", "Save"]);
		await press("Down");
		expect(focused()).toBe("item Save");
	});

	it("has a label that neither the mouse nor a key stops at", async () => {
		const { log, openByMouse, click, hover, listed, highlighted } = await drawMenu({
			items: [{ label: "Text", kind: "group", items: [{ label: "Copy" }] }],
		});
		await openByMouse();
		await hover("Text");
		expect(highlighted()).toEqual([]);
		await click("Text");
		expect(listed()).not.toBeNull();
		expect(log).toEqual([]);
	});
});
