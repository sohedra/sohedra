// The select entry's runtime contract: the Select namespace's 23 parts and useFilter, and the
// data-attribute and CSS-variable groups, the same from the library's entry, with `data-instant` on
// Popup and Positioner, and the highlight and filter types in the namespace and flat.

import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "#lib/components/select/index.js";
import type {
	Select,
	SelectFilter,
	SelectFilterOptions,
	SelectFilterProviderChangeEventDetails,
	SelectFilterProviderChangeEventReason,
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
			"Clear",
			"Empty",
			"FilterProvider",
			"Group",
			"GroupLabel",
			"Icon",
			"Input",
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
			"useFilter",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"Select",
			"SelectArrowDataAttributes",
			"SelectBackdropDataAttributes",
			"SelectClearDataAttributes",
			"SelectIconDataAttributes",
			"SelectInputDataAttributes",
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

	it("names the Input's and the Clear's data attributes", () => {
		expect(entry.SelectInputDataAttributes).toEqual({ highlighted: "data-highlighted" });
		expect(entry.SelectClearDataAttributes).toEqual({ disabled: "data-disabled" });
	});

	it("types the filter query's details in the FilterProvider namespace and flat, and useFilter", () => {
		expectTypeOf<Select.FilterProvider.ChangeEventReason>().toEqualTypeOf<
			"input-change" | "input-clear" | "clear-press" | "popup-close"
		>();
		expectTypeOf<Select.FilterProvider.ChangeEventReason>().toEqualTypeOf<SelectFilterProviderChangeEventReason>();
		expectTypeOf<Select.FilterProvider.ChangeEventDetails>().toEqualTypeOf<SelectFilterProviderChangeEventDetails>();
		expectTypeOf<SelectFilterProviderChangeEventDetails["isItemPress"]>().toEqualTypeOf<
			boolean | undefined
		>();
		expectTypeOf(entry.Select.useFilter)
			.parameter(0)
			.toEqualTypeOf<SelectFilterOptions | undefined>();
		expectTypeOf(entry.Select.useFilter).returns.toEqualTypeOf<SelectFilter>();
		expectTypeOf<SelectFilterOptions["locale"]>().toEqualTypeOf<Intl.LocalesArgument | undefined>();
	});
});
