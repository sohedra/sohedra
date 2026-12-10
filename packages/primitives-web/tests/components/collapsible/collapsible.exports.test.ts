// The ./collapsible entry: the same parts and styling hooks as the package entry.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/collapsible/index.js";
import * as library from "#lib/index.js";

describe("Collapsible exports", () => {
	it("gives the same Collapsible parts and attributes from the library and the collapsible entry", () => {
		expect(library.Collapsible).toBe(entry.Collapsible);
		expect(library.CollapsiblePanelCssVariables).toBe(entry.CollapsiblePanelCssVariables);
		expect(Object.keys(entry).sort()).toEqual([
			"Collapsible",
			"CollapsiblePanelCssVariables",
			"CollapsiblePanelDataAttributes",
			"CollapsibleRootDataAttributes",
			"CollapsibleTriggerDataAttributes",
		]);
		expect(Object.keys(entry.Collapsible).sort()).toEqual(["Panel", "Root", "Trigger"]);
	});

	it("exports the Collapsible data attributes and CSS variables", () => {
		const openClosed = {
			open: "data-open",
			closed: "data-closed",
			startingStyle: "data-starting-style",
			endingStyle: "data-ending-style",
		};
		expect(entry.CollapsibleRootDataAttributes).toEqual(openClosed);
		expect(entry.CollapsiblePanelDataAttributes).toEqual(openClosed);
		expect(entry.CollapsibleTriggerDataAttributes).toEqual({
			panelOpen: "data-panel-open",
			disabled: "data-disabled",
		});
		expect(entry.CollapsiblePanelCssVariables).toEqual({
			collapsiblePanelHeight: "--collapsible-panel-height",
			collapsiblePanelWidth: "--collapsible-panel-width",
		});
	});
});
