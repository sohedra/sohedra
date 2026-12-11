// What a popup inside a composite widget (a toolbar, a menubar) does with the keys that make the
// widget's moves: it stops their propagation, so the widget doesn't move its tab stop while the
// popup's content still handles them.
import { isRovingMove } from "@sohedra/primitives-core/foundation/composite";
import type { KeyboardEventHandler } from "svelte/elements";

import { closest, type Props } from "../kernel/index.js";
import { readMove } from "../move/index.js";
import { COMPOSITE_ROOT_ATTRIBUTE } from "./composite-markers.js";

/** Whether `event`'s key makes a move a composite widget acts on. */
function isCompositeKey(event: KeyboardEvent): boolean {
	const input = readMove(event);
	return input !== null && isRovingMove(input.move);
}

/** For a popup element: keeps the composite widget's keys from reaching a widget around it. */
export function createCompositeKeyStop(): Props {
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (isCompositeKey(event)) {
			event.stopPropagation();
		}
	};
	return { onkeydown };
}

/**
 * For a dialog's popup element: keeps the composite widget's keys from a composite root around
 * the element in the document, and from the menu the dialog sits in (`insideMenu`: a menu handles
 * keys from the popups it portals), and lets them reach the page's listeners everywhere else.
 */
export function createEnclosedCompositeKeyStop(
	options: { readonly insideMenu?: boolean | undefined } = {},
): Props {
	const insideMenu = options.insideMenu ?? false;
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (
			isCompositeKey(event) &&
			(insideMenu || closest(event.currentTarget, `[${COMPOSITE_ROOT_ATTRIBUTE}]`) !== null)
		) {
			event.stopPropagation();
		}
	};
	return { onkeydown };
}
