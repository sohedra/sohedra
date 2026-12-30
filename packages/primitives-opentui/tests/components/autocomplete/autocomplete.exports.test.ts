import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/autocomplete/index.js";
import type {
	Autocomplete,
	AutocompleteFilter,
} from "../../../src/components/autocomplete/index.js";
import { Combobox } from "../../../src/components/combobox/index.js";

describe("Autocomplete exports", () => {
	it("are Combobox's parts, with a Root and a Value of their own and without what selects", () => {
		const own = Object.keys(entry.Autocomplete).filter(
			(name) =>
				entry.Autocomplete[name as keyof typeof entry.Autocomplete] !==
				Combobox[name as keyof typeof Combobox],
		);
		expect(own.toSorted()).toEqual(["Root", "Value", "useFilter"]);
		const left = Object.keys(Combobox).filter((name) => !(name in entry.Autocomplete));
		expect(left.toSorted()).toEqual([
			"Chip",
			"ChipRemove",
			"Chips",
			"ItemIndicator",
			"Label",
			"createItems",
		]);
	});

	it("types the value as a text, an item without a selection, and useFilter", () => {
		type OnChange = NonNullable<Autocomplete.Root.Props<string>["onValueChange"]>;
		expectTypeOf<Parameters<OnChange>[0]>().toEqualTypeOf<string>();
		expectTypeOf<Autocomplete.Item.State>().not.toHaveProperty("selected");
		expectTypeOf<Autocomplete.InputGroup.State>().not.toHaveProperty("required");
		expectTypeOf(entry.Autocomplete.useFilter).returns.toEqualTypeOf<AutocompleteFilter>();
	});
});
