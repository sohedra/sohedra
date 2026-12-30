import type { LynxElement, LynxKeyEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/menu/index.js";
import type {
	Menu,
	MenuFilter,
	MenuFilterOptions,
	MenuFilterProviderChangeEventDetails,
	MenuFilterProviderChangeEventReason,
	MenuItemProps,
	MenuRootHighlightEventDetails,
	MenuRootHighlightEventReason,
	MenuRootProps,
} from "../../../src/index.js";

describe("Menu's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Menu).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"CheckboxItem",
			"CheckboxItemIndicator",
			"Clear",
			"Empty",
			"FilterProvider",
			"Group",
			"GroupLabel",
			"Handle",
			"Input",
			"Item",
			"List",
			"Popup",
			"Portal",
			"Positioner",
			"RadioGroup",
			"RadioItem",
			"RadioItemIndicator",
			"Root",
			"Separator",
			"SubmenuRoot",
			"SubmenuTrigger",
			"Trigger",
			"Viewport",
			"createHandle",
			"useFilter",
		]);
	});

	it("type the highlight's details in the Root namespace and flat", () => {
		expectTypeOf<Menu.Root.HighlightEventReason>().toEqualTypeOf<MenuRootHighlightEventReason>();
		expectTypeOf<Menu.Root.HighlightEventDetails>().toEqualTypeOf<MenuRootHighlightEventDetails>();
		expectTypeOf<MenuRootHighlightEventReason>().toEqualTypeOf<"keyboard" | "pointer" | "none">();
		type Item = Parameters<NonNullable<MenuRootProps["onItemHighlighted"]>>[0];
		expectTypeOf<Item>().toEqualTypeOf<LynxElement | undefined>();
	});

	it("type the query's details in the FilterProvider namespace and flat, and useFilter", () => {
		expectTypeOf<Menu.FilterProvider.ChangeEventReason>().toEqualTypeOf<
			"input-change" | "input-clear" | "clear-press" | "popup-close"
		>();
		expectTypeOf<Menu.FilterProvider.ChangeEventReason>().toEqualTypeOf<MenuFilterProviderChangeEventReason>();
		expectTypeOf<Menu.FilterProvider.ChangeEventDetails>().toEqualTypeOf<MenuFilterProviderChangeEventDetails>();
		expectTypeOf(entry.Menu.useFilter).parameter(0).toEqualTypeOf<MenuFilterOptions | undefined>();
		expectTypeOf(entry.Menu.useFilter).returns.toEqualTypeOf<MenuFilter>();
	});

	it("give a press handler Lynx's events: a touch, or a desktop's key", () => {
		type PressEvent = Parameters<NonNullable<MenuItemProps["ontap"]>>[0];
		expectTypeOf<LynxTouchEvent | LynxKeyEvent>().toExtend<
			Omit<PressEvent, "preventSohedraHandler" | "sohedraHandlerPrevented">
		>();
	});

	it("type the payload of a handle's triggers", () => {
		const handle = entry.Menu.createHandle<string>();
		expect(handle).toBeInstanceOf(entry.Menu.Handle);
		expectTypeOf(handle).toEqualTypeOf<Menu.Handle<string>>();
		expect(handle.isOpen).toBe(false);
	});
});
