// Where a press outside a dialog landed, as the dialog's store asks: the store decides whether it
// dismisses.
import type { DialogStore } from "@sohedra/primitives-core/dialog";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/**
 * Whether a press outside closes the dialog: the store's answer for where it landed (its own
 * backdrop, or an element around the popup, such as a Viewport).
 */
export function isDialogDismissingPress(
	dialog: DialogStore<unknown, LynxTypes>,
	event: LynxTouchEvent,
): boolean {
	const target = event.target;
	const { popupElement } = dialog.popup;
	return dialog.dismissesOnOutsidePress({
		primary: true,
		hasBackdrop: dialog.hasBackdrop,
		onOwnBackdrop:
			target === dialog.internalBackdropElement ||
			target === dialog.backdropElement ||
			(target !== null && target.contains(popupElement)),
	});
}
