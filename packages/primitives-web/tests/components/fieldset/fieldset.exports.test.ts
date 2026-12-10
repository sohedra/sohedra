// The Fieldset parts the package entry and the fieldset entry export.
import { describe, expect, it } from "vitest";

import { Fieldset } from "#lib/components/fieldset/index.js";
import { Fieldset as RootFieldset } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Fieldset parts from the library and the fieldset entry", () => {
		expect(RootFieldset.Root).toBe(Fieldset.Root);
		expect(RootFieldset.Legend).toBe(Fieldset.Legend);
		expect(Object.keys(Fieldset).sort()).toEqual(["Legend", "Root"]);
	});
});
