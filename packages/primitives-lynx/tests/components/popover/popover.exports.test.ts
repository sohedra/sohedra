import type { LynxKeyEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/popover/index.js";
import type {
	Popover,
	PopoverHandle,
	PopoverRootChangeEventDetails,
	PopoverRootChangeEventReason,
	PopoverRootProps,
	PopoverTriggerProps,
} from "../../../src/index.js";

describe("Popover's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Popover).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Close",
			"Description",
			"Handle",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"Title",
			"Trigger",
			"Viewport",
			"createHandle",
		]);
	});

	it("type the change's details in the Root namespace and flat", () => {
		expectTypeOf<Popover.Root.ChangeEventReason>().toEqualTypeOf<PopoverRootChangeEventReason>();
		expectTypeOf<Popover.Root.ChangeEventDetails>().toEqualTypeOf<PopoverRootChangeEventDetails>();
		type Details = Parameters<NonNullable<PopoverRootProps["onOpenChange"]>>[1];
		expectTypeOf<Details>().toEqualTypeOf<PopoverRootChangeEventDetails>();
	});

	it("give a press handler Lynx's events: a touch, or a desktop's key", () => {
		type PressEvent = Parameters<NonNullable<PopoverTriggerProps["ontap"]>>[0];
		expectTypeOf<LynxTouchEvent | LynxKeyEvent>().toExtend<
			Omit<PressEvent, "preventSohedraHandler" | "sohedraHandlerPrevented">
		>();
	});

	it("type the payload of a handle's triggers", () => {
		const handle = entry.Popover.createHandle<string>();
		expect(handle).toBeInstanceOf(entry.Popover.Handle);
		expectTypeOf(handle).toEqualTypeOf<Popover.Handle<string>>();
		expectTypeOf(handle).toEqualTypeOf<PopoverHandle<string>>();
		expect(handle.isOpen).toBe(false);
	});
});
