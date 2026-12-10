// The items a toolbar's navigation skips, as facts in and an outcome out.
import { describe, expect, it } from "vitest";

import { getSkippedIndices } from "../../../src/components/toolbar/toolbar-rules.js";

/** A registered entry at `index` with `metadata`. */
const entry = (
	index: number,
	metadata: { disabled: boolean; focusableWhenDisabled: boolean } | null,
) => ({
	index,
	element: {},
	registration: {
		metadata,
		facts: () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "" }),
	},
});

describe("getSkippedIndices", () => {
	it("skips items disabled and not focusable when disabled, and keeps the rest", () => {
		expect(
			getSkippedIndices([
				entry(0, { disabled: false, focusableWhenDisabled: false }),
				entry(1, { disabled: true, focusableWhenDisabled: true }),
				entry(2, { disabled: true, focusableWhenDisabled: false }),
				entry(3, null),
			]),
		).toEqual([2]);
	});
});
