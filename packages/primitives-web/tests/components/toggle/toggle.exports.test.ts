// What the package entry and the toggle entry export for Toggle, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/toggle/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Toggle from the library and the toggle entry", () => {
		expect(library.Toggle).toBe(entry.Toggle);
		expect(library.ToggleDataAttributes).toBe(entry.ToggleDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["Toggle", "ToggleDataAttributes"]);
	});

	it("exports the Toggle data attributes", () => {
		expect(entry.ToggleDataAttributes).toEqual({
			pressed: "data-pressed",
			disabled: "data-disabled",
		});
	});
});
