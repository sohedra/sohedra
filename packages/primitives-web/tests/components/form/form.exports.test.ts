// What the package entry and the form entry export for Form.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/form/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Form from the library and the form entry", () => {
		expect(library.Form).toBe(entry.Form);
		expect(Object.keys(entry)).toEqual(["Form"]);
	});
});
