// Autocomplete (exports): gives the same Autocomplete from the library and the autocomplete entry;
// reuses Combobox; leaves out what an autocomplete never renders

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/autocomplete/index.js";
import { Combobox } from "#lib/components/combobox/index.js";
import { Select } from "#lib/components/select/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Autocomplete from the library and the autocomplete entry", () => {
		expect(library.Autocomplete).toBe(entry.Autocomplete);
		expect(Object.keys(entry.Autocomplete).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Clear",
			"Collection",
			"Empty",
			"Group",
			"GroupLabel",
			"Icon",
			"Input",
			"InputGroup",
			"Item",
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
			"useFilter",
			"useFilteredItems",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"Autocomplete",
			"AutocompleteArrowDataAttributes",
			"AutocompleteBackdropDataAttributes",
			"AutocompleteClearDataAttributes",
			"AutocompleteInputDataAttributes",
			"AutocompleteInputGroupDataAttributes",
			"AutocompleteItemDataAttributes",
			"AutocompletePopupDataAttributes",
			"AutocompletePositionerCssVariables",
			"AutocompletePositionerDataAttributes",
			"AutocompleteSeparatorDataAttributes",
			"AutocompleteTriggerDataAttributes",
		]);
		const libraryExports: Record<string, unknown> = library;
		for (const [name, value] of Object.entries(entry)) {
			expect(libraryExports[name]).toBe(value);
		}
	});

	it("reuses Combobox's parts and the core filter", () => {
		const shared = [
			"Input",
			"InputGroup",
			"Trigger",
			"Icon",
			"Clear",
			"List",
			"Status",
			"Portal",
			"Backdrop",
			"Positioner",
			"Popup",
			"Arrow",
			"Group",
			"GroupLabel",
			"Item",
			"Row",
			"Collection",
			"Empty",
			"Separator",
			"useFilteredItems",
		] as const;
		for (const name of shared) {
			expect(entry.Autocomplete[name]).toBe(Combobox[name]);
		}
		expect(entry.Autocomplete.Root).not.toBe(Combobox.Root);
		expect(entry.Autocomplete.Value).not.toBe(Combobox.Value);
		// The core filter (upstream's `useCoreFilter`), as Select's; Combobox's adds the selection.
		expect(entry.Autocomplete.useFilter).toBe(Select.useFilter);
		expect(entry.Autocomplete.useFilter).not.toBe(Combobox.useFilter);
	});

	it("leaves out what an autocomplete never renders", () => {
		expect(entry.AutocompleteTriggerDataAttributes).not.toHaveProperty("placeholder");
		expect(entry.AutocompleteInputGroupDataAttributes).not.toHaveProperty("placeholder");
		expect(entry.AutocompleteInputGroupDataAttributes).not.toHaveProperty("required");
		expect(entry.AutocompleteItemDataAttributes).toEqual({
			highlighted: "data-highlighted",
			disabled: "data-disabled",
		});
	});

	it("names data-instant among the Popup's and the Positioner's data attributes", () => {
		expect(entry.AutocompletePopupDataAttributes).toHaveProperty("instant", "data-instant");
		expect(entry.AutocompletePositionerDataAttributes).toHaveProperty("instant", "data-instant");
	});
});
