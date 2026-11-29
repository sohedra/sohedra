// The checkbox entry's runtime contract: the Checkbox namespace's parts and its data attributes,
// the same from the library's entry.
import { describe, expect, it } from "vitest";

import {
	Checkbox,
	CheckboxIndicatorDataAttributes,
	CheckboxRootDataAttributes as EntryRootDataAttributes,
} from "#lib/components/checkbox/index.js";
import { CheckboxRootDataAttributes, Checkbox as RootCheckbox } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Checkbox parts from the library and the checkbox entry", () => {
		expect(RootCheckbox.Root).toBe(Checkbox.Root);
		expect(RootCheckbox.Indicator).toBe(Checkbox.Indicator);
		expect(Object.keys(Checkbox).sort()).toEqual(["Indicator", "Root"]);
	});

	it("exports the data attributes", () => {
		expect(CheckboxRootDataAttributes).toBe(EntryRootDataAttributes);
		expect(Object.values(CheckboxRootDataAttributes)).toContain("data-indeterminate");
		expect(CheckboxIndicatorDataAttributes.endingStyle).toBe("data-ending-style");
	});
});
