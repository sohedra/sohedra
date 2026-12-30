import type { KeyEvent, MouseEvent } from "@opentui/core";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/tooltip/index.js";
import type {
	Tooltip,
	TooltipHandle,
	TooltipRootChangeEventDetails,
} from "../../../src/components/tooltip/index.js";

describe("Tooltip exports", () => {
	it("types the details of a change in the Root namespace and flat", () => {
		expectTypeOf<Tooltip.Root.ChangeEventDetails>().toEqualTypeOf<TooltipRootChangeEventDetails>();
		expectTypeOf<TooltipRootChangeEventDetails["event"]>().toExtend<
			KeyEvent | MouseEvent | undefined
		>();
	});

	it("types a handle by its payload", () => {
		const handle = entry.Tooltip.createHandle<string>();
		expectTypeOf(handle).toEqualTypeOf<TooltipHandle<string>>();
		expect(handle).toBeInstanceOf(entry.Tooltip.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
