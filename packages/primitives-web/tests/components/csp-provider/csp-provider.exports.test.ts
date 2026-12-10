// What the package entry and the csp-provider entry export: the CSPProvider component.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/csp-provider/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same CSPProvider from the library and the csp-provider entry", () => {
		expect(Object.keys(entry).sort()).toEqual(["CSPProvider"]);
		expect(library.CSPProvider).toBe(entry.CSPProvider);
	});
});
