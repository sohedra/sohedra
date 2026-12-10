// What a combobox reads from the page when it decides: the input's text and focus, and where its
// list is rendered.
import type { ComboboxPlatformView, ComboboxStore } from "@sohedra/primitives-core/combobox";

import {
	activeElement,
	closest,
	isHTMLElement,
	ownerDocument,
	type WebTypes,
} from "../../foundation/kernel/index.js";

/**
 * The page facts of the combobox `combobox` returns, read when the store asks: the store is built
 * with them, so it is reached through a function.
 */
export function comboboxPlatformView(
	combobox: () => ComboboxStore<WebTypes>,
): ComboboxPlatformView<WebTypes> {
	return {
		gridRow(element) {
			return closest(element, '[role="row"]');
		},
		keyboardClick(event) {
			// A key's click, or the key itself (Enter on the highlighted item), counts no clicks.
			return event instanceof UIEvent && event.detail === 0;
		},
		inForm(element) {
			return element instanceof HTMLInputElement && element.form !== null;
		},
		inputText() {
			const input = combobox().elements.input;
			return input instanceof HTMLInputElement ? input.value : null;
		},
		inputFocused() {
			const input = combobox().elements.input;
			return input != null && activeElement(ownerDocument(input)) === input;
		},
		positionerVisible() {
			const positioner = combobox().popup.positionerElement;
			return isHTMLElement(positioner) && !positioner.hidden;
		},
		inlineInDialog() {
			const positioner = combobox().popup.positionerElement;
			return closest(positioner, '[role="dialog"]') !== null;
		},
	};
}
