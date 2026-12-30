import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/combobox/index.js";
import type {
	Combobox,
	ComboboxFilter,
	ComboboxFilterOptions,
	ComboboxInputState,
	ComboboxRootHighlightEventDetails,
	ComboboxRootHighlightEventReason,
	ComboboxTriggerState,
} from "../../../src/index.js";

describe("Combobox's exports", () => {
	it("have the parts in one namespace", () => {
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
	});

	it("type the highlight's details in the Root namespace and flat", () => {
		expectTypeOf<Combobox.Root.HighlightEventReason>().toEqualTypeOf<
			"keyboard" | "pointer" | "none"
		>();
		expectTypeOf<Combobox.Root.HighlightEventReason>().toEqualTypeOf<ComboboxRootHighlightEventReason>();
		expectTypeOf<Combobox.Root.HighlightEventDetails>().toEqualTypeOf<ComboboxRootHighlightEventDetails>();
	});

	it("type the value by `multiple`, and the filter", () => {
		type One = Parameters<NonNullable<Combobox.Root.Props<string>["onValueChange"]>>[0];
		type Several = Parameters<NonNullable<Combobox.Root.Props<string, true>["onValueChange"]>>[0];
		expectTypeOf<One>().toEqualTypeOf<string | null>();
		expectTypeOf<Several>().toEqualTypeOf<string[]>();
		expectTypeOf(entry.Combobox.useFilter)
			.parameter(0)
			.toEqualTypeOf<ComboboxFilterOptions | undefined>();
		expectTypeOf(entry.Combobox.useFilter).returns.toEqualTypeOf<ComboboxFilter>();
	});

	it("say on the input and the trigger whether a value is required", () => {
		expectTypeOf<ComboboxInputState["required"]>().toEqualTypeOf<boolean>();
		expectTypeOf<ComboboxTriggerState["required"]>().toEqualTypeOf<boolean>();
		expectTypeOf<Combobox.InputGroup.State>().not.toHaveProperty("required");
	});
});
