// Menubar's exports: the same component from the library and the entry, and its data attributes.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/menubar/index.js";
import { Menubar as RootMenubar, MenubarDataAttributes as RootAttributes } from "#lib/index.js";

describe("Menubar exports", () => {
	it("gives the same Menubar from the library and the menubar entry", () => {
		expect(RootMenubar).toBe(entry.Menubar);
		expect(RootAttributes).toBe(entry.MenubarDataAttributes);
	});

	it("exports the Menubar data attributes", () => {
		expect(entry.MenubarDataAttributes).toEqual({
			modal: "data-modal",
			orientation: "data-orientation",
			hasSubmenuOpen: "data-has-submenu-open",
		});
	});
});
