// Combobox (exports): gives the same Combobox from the library and the combobox entry

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/combobox/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Combobox from the library and the combobox entry", () => {
		expect(library.Combobox).toBe(entry.Combobox);
		expect(Object.keys(entry.Combobox).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Chip",
			"ChipRemove",
			"Chips",
			"Clear",
			"Collection",
			"Empty",
			"Group",
			"GroupLabel",
			"Icon",
			"Input",
			"InputGroup",
			"Item",
			"ItemIndicator",
			"Label",
			"List",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"Row",
			"Separator",
			"Status",
			"Trigger",
			"Value",
			"createItems",
			"useFilter",
			"useFilteredItems",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"Combobox",
			"ComboboxArrowDataAttributes",
			"ComboboxBackdropDataAttributes",
			"ComboboxClearDataAttributes",
			"ComboboxInputDataAttributes",
			"ComboboxInputGroupDataAttributes",
			"ComboboxItemDataAttributes",
			"ComboboxItemIndicatorDataAttributes",
			"ComboboxPopupDataAttributes",
			"ComboboxPositionerCssVariables",
			"ComboboxPositionerDataAttributes",
			"ComboboxSeparatorDataAttributes",
			"ComboboxTriggerDataAttributes",
		]);
		const libraryExports: Record<string, unknown> = library;
		for (const [name, value] of Object.entries(entry)) {
			expect(libraryExports[name]).toBe(value);
		}
	});

	it("names data-instant among the Popup's and the Positioner's data attributes", () => {
		expect(entry.ComboboxPopupDataAttributes).toHaveProperty("instant", "data-instant");
		expect(entry.ComboboxPositionerDataAttributes).toHaveProperty("instant", "data-instant");
	});
});
