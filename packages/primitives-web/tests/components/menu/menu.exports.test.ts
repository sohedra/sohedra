// Menu's exports: the same parts from the library and the entry, its attribute and variable names,
// the filter's default matchers and its handles.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/menu/index.js";
import { Separator } from "#lib/components/separator/index.js";
import * as library from "#lib/index.js";

describe("Menu exports", () => {
	it("gives the same Menu from the library and the menu entry", () => {
		expect(library.Menu).toBe(entry.Menu);
		expect(entry.Menu.Separator).toBe(Separator);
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
			"LinkItem",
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
		expect(Object.keys(entry).sort()).toEqual([
			"Menu",
			"MenuArrowDataAttributes",
			"MenuBackdropDataAttributes",
			"MenuCheckboxItemDataAttributes",
			"MenuCheckboxItemIndicatorDataAttributes",
			"MenuClearDataAttributes",
			"MenuInputDataAttributes",
			"MenuItemDataAttributes",
			"MenuLinkItemDataAttributes",
			"MenuPopupDataAttributes",
			"MenuPositionerCssVariables",
			"MenuPositionerDataAttributes",
			"MenuRadioGroupDataAttributes",
			"MenuRadioItemDataAttributes",
			"MenuRadioItemIndicatorDataAttributes",
			"MenuSeparatorDataAttributes",
			"MenuSubmenuTriggerDataAttributes",
			"MenuTriggerDataAttributes",
			"MenuViewportCssVariables",
			"MenuViewportDataAttributes",
		]);
	});

	it("gives Menu.useFilter the default matchers", () => {
		const filter = entry.Menu.useFilter();
		expect(filter.contains("Café", "cafe")).toBe(true);
		expect(entry.Menu.useFilter()).toBe(filter);
	});

	it("creates handles", () => {
		const handle = entry.Menu.createHandle();
		expect(handle).toBeInstanceOf(entry.Menu.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
