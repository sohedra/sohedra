// What the package entry and the toolbar entry export for Toolbar, and its data attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/toolbar/index.js";
import { Toolbar as RootToolbar, ToolbarButtonDataAttributes } from "#lib/index.js";

describe("exports", () => {
	it("gives the same Toolbar parts from the library and the toolbar entry", () => {
		expect(RootToolbar.Root).toBe(entry.Toolbar.Root);
		expect(ToolbarButtonDataAttributes).toBe(entry.ToolbarButtonDataAttributes);
		expect(Object.keys(entry.Toolbar).sort()).toEqual([
			"Button",
			"Group",
			"Input",
			"Link",
			"Root",
			"Separator",
		]);
	});

	it("exports the Toolbar data attributes", () => {
		expect(entry.ToolbarRootDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
		});
		expect(entry.ToolbarGroupDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
		});
		expect(entry.ToolbarButtonDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
			focusable: "data-focusable",
		});
		expect(entry.ToolbarInputDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
			focusable: "data-focusable",
		});
		expect(entry.ToolbarLinkDataAttributes).toEqual({ orientation: "data-orientation" });
		expect(entry.ToolbarSeparatorDataAttributes).toEqual({ orientation: "data-orientation" });
	});
});
