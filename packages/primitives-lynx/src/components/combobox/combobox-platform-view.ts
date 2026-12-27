// What a combobox reads from Lynx when it decides: the input's text, and where its list is rendered.
import type { ComboboxPlatformView, ComboboxStore } from "@sohedra/primitives-core/combobox";

import type { LynxTypes } from "../../foundation/kernel/index.js";
import { gridRows } from "./combobox-marks.js";

/**
 * The facts of the combobox `combobox` returns, read when the store asks: the store is built with them,
 * so it is reached through a function. `fixed.inDialog`: whether the combobox is in a dialog.
 */
export function comboboxPlatformView(
	combobox: () => ComboboxStore<LynxTypes>,
	fixed: { readonly inDialog: boolean },
): ComboboxPlatformView<LynxTypes> {
	return {
		gridRow: gridRows.around,
		keyboardClick: (event) =>
			// Boundary: every event of Lynx has its type; a change from code has no event.
			(event as { type?: string } | undefined)?.type === "keydown",
		// The input stands for the value: there is no hidden input.
		inForm: () => false,
		inputText() {
			const { elements, inputText } = combobox();
			return elements.input ? inputText : null;
		},
		positionerVisible: () => combobox().popup.mounted,
		inlineInDialog: () => fixed.inDialog,
		freesInput: true,
	};
}
