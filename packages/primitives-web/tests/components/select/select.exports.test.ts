// The select entry's runtime contract: the Select namespace's 19 parts and the data-attribute and
// CSS-variable groups, the same from the library's entry.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/select/index.js";
import * as library from "#lib/index.js";

describe("Select exports", () => {
	it("gives the same Select from the library and the select entry", () => {
		expect(library.Select).toBe(entry.Select);
		expect(Object.keys(entry.Select).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Group",
			"GroupLabel",
			"Icon",
			"Item",
			"ItemIndicator",
			"ItemText",
			"Label",
			"List",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"ScrollDownArrow",
			"ScrollUpArrow",
			"Separator",
			"Trigger",
			"Value",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"Select",
			"SelectArrowDataAttributes",
			"SelectBackdropDataAttributes",
			"SelectIconDataAttributes",
			"SelectItemDataAttributes",
			"SelectItemIndicatorDataAttributes",
			"SelectPopupDataAttributes",
			"SelectPositionerCssVariables",
			"SelectPositionerDataAttributes",
			"SelectScrollDownArrowDataAttributes",
			"SelectScrollUpArrowDataAttributes",
			"SelectSeparatorDataAttributes",
			"SelectTriggerDataAttributes",
			"SelectValueDataAttributes",
		]);
	});
});
