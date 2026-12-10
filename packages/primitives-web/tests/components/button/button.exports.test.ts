// What the package entry and the button entry export for Button, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/button/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Button from the library and the button entry", () => {
		expect(library.Button).toBe(entry.Button);
		expect(library.ButtonDataAttributes).toBe(entry.ButtonDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["Button", "ButtonDataAttributes"]);
	});

	it("exports the Button data attributes", () => {
		expect(entry.ButtonDataAttributes).toEqual({ disabled: "data-disabled" });
	});
});
