// What the package entry and the direction-provider entry export: the provider and useDirection.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/direction-provider/index.js";
import * as library from "#lib/index.js";

describe("direction-provider exports", () => {
	it("exposes the public direction-provider API from its entry and the library", () => {
		expect(Object.keys(entry).sort()).toEqual(["DirectionProvider", "useDirection"]);
		expect(library.DirectionProvider).toBe(entry.DirectionProvider);
		expect(library.useDirection).toBe(entry.useDirection);
	});
});
