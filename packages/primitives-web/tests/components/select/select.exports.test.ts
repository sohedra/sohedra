// The select entry's runtime contract: the Select namespace's 19 parts and the data-attribute and
// CSS-variable groups, the same from the library's entry, with `data-instant` on Popup and Positioner,
// and the highlight event types in the namespace and flat.

import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "#lib/components/select/index.js";
import type {
	Select,
	SelectRootHighlightEventDetails,
	SelectRootHighlightEventReason,
} from "#lib/components/select/index.js";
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

	it("names data-instant among the Popup's and the Positioner's data attributes", () => {
		expect(entry.SelectPopupDataAttributes).toHaveProperty("instant", "data-instant");
		expect(entry.SelectPositionerDataAttributes).toHaveProperty("instant", "data-instant");
	});

	it("types onItemHighlighted's details in the Root namespace and flat", () => {
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<
			"keyboard" | "pointer" | "none"
		>();
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<SelectRootHighlightEventReason>();
		expectTypeOf<Select.Root.HighlightEventDetails>().toEqualTypeOf<SelectRootHighlightEventDetails>();
		expectTypeOf<
			Extract<SelectRootHighlightEventDetails, { reason: "pointer" }>["event"]
		>().toEqualTypeOf<MouseEvent | PointerEvent>();
		expectTypeOf<SelectRootHighlightEventDetails["index"]>().toEqualTypeOf<number>();
	});
});
