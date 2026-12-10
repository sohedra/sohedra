// What the package entry and the separator entry export for Separator, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/separator/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Separator from the library and the separator entry", () => {
		expect(library.Separator).toBe(entry.Separator);
		expect(library.SeparatorDataAttributes).toBe(entry.SeparatorDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["Separator", "SeparatorDataAttributes"]);
	});

	it("exports the Separator data attributes", () => {
		expect(entry.SeparatorDataAttributes).toEqual({ orientation: "data-orientation" });
	});
});
