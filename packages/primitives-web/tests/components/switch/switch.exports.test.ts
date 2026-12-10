// The switch entry's runtime contract: the Switch namespace's parts, the same from the library's
// entry.
import { describe, expect, it } from "vitest";

import { Switch } from "#lib/components/switch/index.js";
import { Switch as RootSwitch } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Switch parts from the library and the switch entry", () => {
		expect(RootSwitch.Root).toBe(Switch.Root);
		expect(RootSwitch.Thumb).toBe(Switch.Thumb);
		expect(Object.keys(Switch).sort()).toEqual(["Root", "Thumb"]);
	});
});
