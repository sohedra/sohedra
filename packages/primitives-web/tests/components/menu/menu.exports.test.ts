// Menu's filter from its entry: the default matchers, the same filter on every call.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/menu/index.js";

describe("Menu exports", () => {
	it("gives Menu.useFilter the default matchers", () => {
		const filter = entry.Menu.useFilter();
		expect(filter.contains("Café", "cafe")).toBe(true);
		expect(entry.Menu.useFilter()).toBe(filter);
	});
});
