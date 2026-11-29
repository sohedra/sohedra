// The checkbox group entry's runtime contract: CheckboxGroup and its data attributes, the same
// from the library's entry.
import { describe, expect, it } from "vitest";

import {
	CheckboxGroup,
	CheckboxGroupDataAttributes as EntryDataAttributes,
} from "#lib/components/checkbox-group/index.js";
import { CheckboxGroupDataAttributes, CheckboxGroup as RootCheckboxGroup } from "#lib/index.js";

describe("exports", () => {
	it("gives the same CheckboxGroup from the library and the checkbox-group entry", () => {
		expect(RootCheckboxGroup).toBe(CheckboxGroup);
		expect(CheckboxGroupDataAttributes).toBe(EntryDataAttributes);
		expect(CheckboxGroupDataAttributes).toEqual({ disabled: "data-disabled" });
	});
});
