// Tooltip's entry: the same namespace as the library's, its parts and data attributes, and the
// handle it creates.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/tooltip/index.js";
import * as library from "#lib/index.js";

describe("Tooltip exports", () => {
	it("gives the same Tooltip from the library and the tooltip entry", () => {
		expect(library.Tooltip).toBe(entry.Tooltip);
		expect(Object.keys(entry.Tooltip).sort()).toEqual([
			"Arrow",
			"Handle",
			"Popup",
			"Portal",
			"Positioner",
			"Provider",
			"Root",
			"Trigger",
			"Viewport",
			"createHandle",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"Tooltip",
			"TooltipArrowDataAttributes",
			"TooltipPopupDataAttributes",
			"TooltipPositionerCssVariables",
			"TooltipPositionerDataAttributes",
			"TooltipTriggerDataAttributes",
			"TooltipViewportCssVariables",
			"TooltipViewportDataAttributes",
		]);
	});

	it("creates handles", () => {
		const handle = entry.Tooltip.createHandle();
		expect(handle).toBeInstanceOf(entry.Tooltip.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
