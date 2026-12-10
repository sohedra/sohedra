// The dialog context every popup Root reads to learn whether it is nested (`isNestedInPopup`); core
// never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/**
 * What a popup Root reads of the dialog it is rendered in: the dialog's node in the popup tree,
 * and whether the dialog itself is nested in a popup.
 */
export interface PopupDialogView {
	readonly nodeId: string | undefined;
	readonly nested: boolean;
}

/** The dialog a popup is rendered in, as every popup Root reads it; unset outside a dialog. */
export const PopupDialogContext = defineContext<PopupDialogView>("Dialog.Root");
