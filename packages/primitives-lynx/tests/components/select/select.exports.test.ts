import type { LynxKeyEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/select/index.js";
import type {
	Select,
	SelectFilter,
	SelectFilterOptions,
	SelectFilterProviderChangeEventDetails,
	SelectFilterProviderChangeEventReason,
	SelectItemProps,
	SelectRootHighlightEventDetails,
	SelectRootHighlightEventReason,
} from "../../../src/index.js";

describe("Select's exports", () => {
	it("have the parts in one namespace", () => {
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
			"Separator",
			"Trigger",
			"Value",
			"useFilter",
		]);
	});

	it("type the highlight's details in the Root namespace and flat", () => {
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<
			"keyboard" | "pointer" | "none"
		>();
		expectTypeOf<Select.Root.HighlightEventReason>().toEqualTypeOf<SelectRootHighlightEventReason>();
		expectTypeOf<Select.Root.HighlightEventDetails>().toEqualTypeOf<SelectRootHighlightEventDetails>();
		expectTypeOf<SelectRootHighlightEventDetails["index"]>().toEqualTypeOf<number>();
	});

	it("type the query's details in the FilterProvider namespace and flat, and useFilter", () => {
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

	it("give a press handler Lynx's events: a touch, or a desktop's key", () => {
		type PressEvent = Parameters<NonNullable<SelectItemProps["ontap"]>>[0];
		expectTypeOf<Extract<PressEvent, { type: string }>>().not.toBeNever();
		expectTypeOf<LynxTouchEvent | LynxKeyEvent>().toExtend<
			Omit<PressEvent, "preventSohedraHandler" | "sohedraHandlerPrevented">
		>();
	});
});
