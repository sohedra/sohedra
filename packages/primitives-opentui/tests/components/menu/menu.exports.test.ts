import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/menu/index.js";
import type {
	Menu,
	MenuFilter,
	MenuFilterOptions,
	MenuFilterProviderChangeEventDetails,
	MenuFilterProviderChangeEventReason,
	MenuHandle,
	MenuRootChangeEventDetails,
	MenuRootHighlightEventDetails,
} from "../../../src/components/menu/index.js";

describe("Menu exports", () => {
	it("types the details of a change and of a highlight in the Root namespace and flat", () => {
		expectTypeOf<Menu.Root.ChangeEventDetails>().toEqualTypeOf<MenuRootChangeEventDetails>();
		expectTypeOf<Menu.Root.HighlightEventReason>().toEqualTypeOf<"keyboard" | "pointer" | "none">();
		expectTypeOf<Menu.Root.HighlightEventDetails>().toEqualTypeOf<MenuRootHighlightEventDetails>();
		expectTypeOf<MenuRootHighlightEventDetails["event"]>().toEqualTypeOf<
			KeyEvent | MouseEvent | undefined
		>();
		expectTypeOf<MenuRootHighlightEventDetails["label"]>().toEqualTypeOf<string | undefined>();
	});

	it("types the filter text's details in the FilterProvider namespace and flat, and useFilter", () => {
		expectTypeOf<Menu.FilterProvider.ChangeEventReason>().toEqualTypeOf<MenuFilterProviderChangeEventReason>();
		expectTypeOf<Menu.FilterProvider.ChangeEventDetails>().toEqualTypeOf<MenuFilterProviderChangeEventDetails>();
		expectTypeOf(entry.Menu.useFilter).parameter(0).toEqualTypeOf<MenuFilterOptions | undefined>();
		expectTypeOf(entry.Menu.useFilter).returns.toEqualTypeOf<MenuFilter>();
	});

	it("types a handle by its payload", () => {
		const handle = entry.Menu.createHandle<string>();
		expectTypeOf(handle).toEqualTypeOf<MenuHandle<string>>();
		expect(handle).toBeInstanceOf(entry.Menu.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
