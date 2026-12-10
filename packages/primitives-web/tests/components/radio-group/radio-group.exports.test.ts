// The radio group entry's runtime contract: RadioGroup and its data attributes, the same from the
// library's entry.
import { describe, expect, it } from "vitest";

import {
	RadioGroup,
	RadioGroupDataAttributes as EntryDataAttributes,
} from "#lib/components/radio-group/index.js";
import { RadioGroupDataAttributes, RadioGroup as RootRadioGroup } from "#lib/index.js";

describe("exports", () => {
	it("gives the same RadioGroup from the library and the radio-group entry", () => {
		expect(RootRadioGroup).toBe(RadioGroup);
		expect(RadioGroupDataAttributes).toBe(EntryDataAttributes);
		expect(RadioGroupDataAttributes).toEqual({ disabled: "data-disabled" });
	});
});
