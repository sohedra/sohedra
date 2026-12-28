import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

import {
	contains,
	getKeyInput,
	getTargetElement,
	isTypeableElement,
	stopEvent,
} from "../kernel/index.js";
import type { TypeaheadView } from "./collection-types.js";

/**
 * Typing to jump to an item, on the web: the handlers go on the trigger and on the popup, and
 * forward keys and focus moves to the store.
 */
export function useTypeahead(store: TypeaheadView): {
	readonly props: {
		readonly onkeydown: KeyboardEventHandler<HTMLElement>;
		readonly onblur: FocusEventHandler<HTMLElement>;
	};
} {
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		// A text field in the popup keeps what is typed in it.
		if (isTypeableElement(getTargetElement(event))) return;
		if (store.typeaheadKeyDown(getKeyInput(event), event)) {
			stopEvent(event);
		}
	};
	const onblur: FocusEventHandler<HTMLElement> = (event) => {
		const next = event.relatedTarget as Element | null;
		store.typeaheadFocusOut(
			contains(store.triggerElement, next) || contains(store.popup.positionerElement, next),
		);
	};
	return { props: { onkeydown, onblur } };
}
