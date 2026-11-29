// The radio entry's runtime contract: the Radio namespace's parts and its data attributes, the
// same from the library's entry.
import { describe, expect, it } from "vitest";

import {
	Radio,
	RadioIndicatorDataAttributes,
	RadioRootDataAttributes as EntryRootDataAttributes,
} from "#lib/components/radio/index.js";
import { Radio as RootRadio, RadioRootDataAttributes } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Radio parts from the library and the radio entry", () => {
		expect(RootRadio.Root).toBe(Radio.Root);
		expect(RootRadio.Indicator).toBe(Radio.Indicator);
		expect(Object.keys(Radio).sort()).toEqual(["Indicator", "Root"]);
	});

	it("exports the data attributes", () => {
		expect(RadioRootDataAttributes).toBe(EntryRootDataAttributes);
		expect(Object.values(RadioRootDataAttributes)).toContain("data-unchecked");
		expect(RadioIndicatorDataAttributes.endingStyle).toBe("data-ending-style");
	});
});
