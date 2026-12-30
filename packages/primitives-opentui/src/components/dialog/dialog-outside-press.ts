import type { MouseEvent } from "@opentui/core";
// Where a press outside a dialog landed, as the dialog's store asks: the store decides whether it
// dismisses.
import type { DialogStore } from "@sohedra/primitives-core/dialog";
import { elementOf } from "@sohedra/svelte-opentui";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/**
 * Whether a press outside closes the dialog: the store's answer for where it landed (its own
 * backdrop, or an element around the popup, such as a Viewport).
 */
export function isDialogDismissingPress(
	dialog: DialogStore<unknown, OpenTUITypes>,
	event: MouseEvent,
): boolean {
	const target = elementOf(event.target);
	const { popupElement } = dialog.popup;
	return dialog.dismissesOnOutsidePress({
		primary: event.button === 0,
		hasBackdrop: dialog.hasBackdrop,
		onOwnBackdrop:
			target === dialog.internalBackdropElement ||
			target === dialog.backdropElement ||
			(target !== null && target.contains(popupElement)),
	});
}
