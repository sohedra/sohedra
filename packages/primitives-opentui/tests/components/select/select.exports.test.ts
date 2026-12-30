import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/select/index.js";
import type {
	Select,
	SelectFilter,
	SelectFilterOptions,
	SelectFilterProviderChangeEventDetails,
	SelectFilterProviderChangeEventReason,
	SelectRootHighlightEventDetails,
	SelectRootHighlightEventReason,
} from "../../../src/components/select/index.js";

describe("Select exports", () => {
	it("types onItemHighlighted's details in the Root namespace and flat", () => {
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<
			"keyboard" | "pointer" | "none"
		>();
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<SelectRootHighlightEventReason>();
		expectTypeOf<Select.Root.HighlightEventDetails>().toEqualTypeOf<SelectRootHighlightEventDetails>();
		expectTypeOf<SelectRootHighlightEventDetails["event"]>().toEqualTypeOf<
			KeyEvent | MouseEvent | undefined
		>();
		expectTypeOf<SelectRootHighlightEventDetails["index"]>().toEqualTypeOf<number>();
	});

	it("types the filter text's details in the FilterProvider namespace and flat, and useFilter", () => {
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
	});
});
