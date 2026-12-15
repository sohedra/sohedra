// The select entry's types: the highlight and filter details in the namespace and flat, and
// useFilter's.

import { describe, expectTypeOf, it } from "vitest";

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

describe("Select exports", () => {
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
