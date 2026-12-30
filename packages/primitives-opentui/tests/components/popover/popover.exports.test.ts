import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/popover/index.js";
import type {
	Popover,
	PopoverHandle,
	PopoverRootChangeEventDetails,
} from "../../../src/components/popover/index.js";

describe("Popover exports", () => {
	it("types the details of a change in the Root namespace and flat", () => {
		expectTypeOf<Popover.Root.ChangeEventDetails>().toEqualTypeOf<PopoverRootChangeEventDetails>();
		expectTypeOf<PopoverRootChangeEventDetails["event"]>().toExtend<
			KeyEvent | MouseEvent | undefined
		>();
	});

	it("types a handle by its payload", () => {
		const handle = entry.Popover.createHandle<string>();
		expectTypeOf(handle).toEqualTypeOf<PopoverHandle<string>>();
		expect(handle).toBeInstanceOf(entry.Popover.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
