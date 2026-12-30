// What a combobox reads from the terminal when it decides: the input's text, and where its list is rendered.
import type { InputRenderable } from "@opentui/core";
import type { ComboboxPlatformView, ComboboxStore } from "@sohedra/primitives-core/combobox";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";
import { gridRows } from "./combobox-marks.js";

/**
 * The facts of the combobox `combobox` returns, read when the store asks: the store is built with them,
 * so it is reached through a function. `fixed.inDialog`: whether the combobox is in a dialog.
 */
export function comboboxPlatformView(
	combobox: () => ComboboxStore<OpenTUITypes>,
	fixed: { readonly inDialog: boolean },
): ComboboxPlatformView<OpenTUITypes> {
	return {
		gridRow: gridRows.around,
		keyboardClick: (event) => event !== undefined && event !== null && "name" in event,
		// The input stands for the value: there is no hidden input.
		inForm: () => false,
		inputText() {
			const { elements } = combobox();
			// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
			return (elements.input?.renderable as InputRenderable | undefined)?.value ?? null;
		},
		positionerVisible: () => combobox().popup.mounted,
		inlineInDialog: () => fixed.inDialog,
		freesInput: true,
	};
}
