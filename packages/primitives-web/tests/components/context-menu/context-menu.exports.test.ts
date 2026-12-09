// ContextMenu's exports: the same parts from the library and the entry, and Menu's parts it shares.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/context-menu/index.js";
import { Menu } from "#lib/components/menu/index.js";
import { Separator } from "#lib/components/separator/index.js";
import * as library from "#lib/index.js";

describe("ContextMenu exports", () => {
	it("gives the same ContextMenu from the library and the context-menu entry", () => {
		expect(library.ContextMenu).toBe(entry.ContextMenu);
		expect(entry.ContextMenu.Separator).toBe(Separator);
		expect(entry.ContextMenu.Item).toBe(Menu.Item);
		expect(entry.ContextMenu.Positioner).toBe(Menu.Positioner);
		expect(Object.keys(entry.ContextMenu).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"CheckboxItem",
			"CheckboxItemIndicator",
			"Group",
			"GroupLabel",
			"Item",
			"LinkItem",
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
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"ContextMenu",
			"ContextMenuArrowDataAttributes",
			"ContextMenuBackdropDataAttributes",
			"ContextMenuCheckboxItemDataAttributes",
			"ContextMenuCheckboxItemIndicatorDataAttributes",
			"ContextMenuItemDataAttributes",
			"ContextMenuLinkItemDataAttributes",
			"ContextMenuPopupDataAttributes",
			"ContextMenuPositionerCssVariables",
			"ContextMenuPositionerDataAttributes",
			"ContextMenuRadioGroupDataAttributes",
			"ContextMenuRadioItemDataAttributes",
			"ContextMenuRadioItemIndicatorDataAttributes",
			"ContextMenuSeparatorDataAttributes",
			"ContextMenuSubmenuTriggerDataAttributes",
			"ContextMenuTriggerDataAttributes",
		]);
		expect(entry.ContextMenuTriggerDataAttributes).toEqual({
			popupOpen: "data-popup-open",
			pressed: "data-pressed",
		});
	});
});
