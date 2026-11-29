// The package entry's runtime contract: every name it exports at runtime, the component namespaces
// and their data attributes and CSS variables.
import { describe, expect, it } from "vitest";

import * as library from "#lib/index.js";

describe("the package entry", () => {
	// The entry holds the components the package has so far; the list grows with each one.
	it("exports the component namespaces and the public utilities at runtime", () => {
		expect(Object.keys(library).sort()).toEqual([
			"Checkbox",
			"CheckboxGroup",
			"CheckboxGroupDataAttributes",
			"CheckboxIndicatorDataAttributes",
			"CheckboxRootDataAttributes",
			"Field",
			"FieldControlDataAttributes",
			"FieldDescriptionDataAttributes",
			"FieldErrorDataAttributes",
			"FieldItemDataAttributes",
			"FieldLabelDataAttributes",
			"FieldRootDataAttributes",
			"Fieldset",
			"FieldsetLegendDataAttributes",
			"Form",
			"Input",
			"InputDataAttributes",
			"Popover",
			"PopoverArrowDataAttributes",
			"PopoverBackdropDataAttributes",
			"PopoverPopupCssVariables",
			"PopoverPopupDataAttributes",
			"PopoverPositionerCssVariables",
			"PopoverPositionerDataAttributes",
			"PopoverTriggerDataAttributes",
			"PopoverViewportCssVariables",
			"PopoverViewportDataAttributes",
			"Radio",
			"RadioGroup",
			"RadioGroupDataAttributes",
			"RadioIndicatorDataAttributes",
			"RadioRootDataAttributes",
			"Select",
			"SelectArrowDataAttributes",
			"SelectBackdropDataAttributes",
			"SelectIconDataAttributes",
			"SelectItemDataAttributes",
			"SelectItemIndicatorDataAttributes",
			"SelectPopupDataAttributes",
			"SelectPositionerCssVariables",
			"SelectPositionerDataAttributes",
			"SelectScrollDownArrowDataAttributes",
			"SelectScrollUpArrowDataAttributes",
			"SelectSeparatorDataAttributes",
			"SelectTriggerDataAttributes",
			"SelectValueDataAttributes",
			"Switch",
			"SwitchRootDataAttributes",
			"SwitchThumbDataAttributes",
		]);
	});
});
