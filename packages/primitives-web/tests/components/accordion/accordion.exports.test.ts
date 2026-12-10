// The ./accordion entry: the same parts and styling hooks as the package entry.

import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/accordion/index.js";
import * as library from "#lib/index.js";

describe("Accordion exports", () => {
	it("gives the same Accordion parts and attributes from the library and the accordion entry", () => {
		expect(library.Accordion).toBe(entry.Accordion);
		expect(library.AccordionPanelCssVariables).toBe(entry.AccordionPanelCssVariables);
		expect(Object.keys(entry).sort()).toEqual([
			"Accordion",
			"AccordionHeaderDataAttributes",
			"AccordionItemDataAttributes",
			"AccordionPanelCssVariables",
			"AccordionPanelDataAttributes",
			"AccordionRootDataAttributes",
			"AccordionTriggerDataAttributes",
		]);
		expect(Object.keys(entry.Accordion).sort()).toEqual([
			"Header",
			"Item",
			"Panel",
			"Root",
			"Trigger",
		]);
	});

	it("exports the Accordion data attributes and CSS variables", () => {
		expect(entry.AccordionRootDataAttributes).toEqual({
			disabled: "data-disabled",
			orientation: "data-orientation",
		});
		const item = { index: "data-index", disabled: "data-disabled", open: "data-open" };
		expect(entry.AccordionItemDataAttributes).toEqual(item);
		expect(entry.AccordionHeaderDataAttributes).toEqual(item);
		expect(entry.AccordionTriggerDataAttributes).toEqual({
			index: "data-index",
			panelOpen: "data-panel-open",
			disabled: "data-disabled",
		});
		expect(entry.AccordionPanelDataAttributes).toEqual({
			index: "data-index",
			open: "data-open",
			orientation: "data-orientation",
			disabled: "data-disabled",
			startingStyle: "data-starting-style",
			endingStyle: "data-ending-style",
		});
		expect(entry.AccordionPanelCssVariables).toEqual({
			accordionPanelHeight: "--accordion-panel-height",
			accordionPanelWidth: "--accordion-panel-width",
		});
	});
});
