// What the package entry and the toggle-group entry export for ToggleGroup, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/toggle-group/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same ToggleGroup from the library and the toggle-group entry", () => {
		expect(library.ToggleGroup).toBe(entry.ToggleGroup);
		expect(library.ToggleGroupDataAttributes).toBe(entry.ToggleGroupDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["ToggleGroup", "ToggleGroupDataAttributes"]);
	});

	it("exports the ToggleGroup data attributes", () => {
		expect(entry.ToggleGroupDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
			multiple: "data-multiple",
		});
	});
});
