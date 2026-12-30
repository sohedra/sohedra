import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/combobox/index.js";
import type {
	Combobox,
	ComboboxFilter,
	ComboboxFilterOptions,
	ComboboxRootChangeEventReason,
	ComboboxRootHighlightEventDetails,
	ComboboxRootHighlightEventReason,
} from "../../../src/components/combobox/index.js";

describe("Combobox exports", () => {
	it("types a change's details and a highlight's in the Root namespace and flat", () => {
		expectTypeOf<Combobox.Root.ChangeEventReason>().toEqualTypeOf<ComboboxRootChangeEventReason>();
		expectTypeOf<Combobox.Root.HighlightEventReason>().toEqualTypeOf<ComboboxRootHighlightEventReason>();
		expectTypeOf<Combobox.Root.HighlightEventReason>().toEqualTypeOf<
			"keyboard" | "pointer" | "none"
		>();
		expectTypeOf<ComboboxRootHighlightEventDetails["event"]>().toEqualTypeOf<
			KeyEvent | MouseEvent | undefined
		>();
	});

	it("types the value by `multiple`", () => {
		type One = NonNullable<Combobox.Root.Props<string>["onValueChange"]>;
		type Several = NonNullable<Combobox.Root.Props<string, true>["onValueChange"]>;
		expectTypeOf<Parameters<One>[0]>().toEqualTypeOf<string | null>();
		expectTypeOf<Parameters<Several>[0]>().toEqualTypeOf<string[]>();
	});

	it("types useFilter, useFilteredItems and createItems", () => {
		expectTypeOf(entry.Combobox.useFilter)
			.parameter(0)
			.toEqualTypeOf<ComboboxFilterOptions | undefined>();
		expectTypeOf(entry.Combobox.useFilter).returns.toEqualTypeOf<ComboboxFilter>();
		expectTypeOf(entry.Combobox.useFilteredItems<number>).returns.toEqualTypeOf<{
			readonly current: number[];
		}>();
	});
});
