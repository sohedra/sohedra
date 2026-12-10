import type { KeyInput } from "@sohedra/primitives-core/foundation/kernel";
import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

import { contains, getKeyInput, stopEvent } from "../kernel/index.js";

/** What typing to jump to an item reads of the component. A part hands its store over as it is. */
export interface TypeaheadView {
	/** The trigger: focus moving between it and the popup keeps a typing session going. */
	readonly triggerElement: Element | null;
	/** The popup, by its positioned element. */
	readonly popup: { readonly positionerElement: Element | null };
	/** A key went down on the trigger or the popup: returns whether to stop it. */
	typeaheadKeyDown(input: KeyInput, event: KeyboardEvent): boolean;
	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut(staysInside: boolean): void;
}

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
