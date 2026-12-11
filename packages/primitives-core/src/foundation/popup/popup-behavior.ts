// How each kind of popup behaves, as plain data: one row per kind, read by a platform's parts and by
// `PopupStore`, which derives the kind's answers from it. Only fixed answers go in a row; one that
// depends on live state is an answer the kind gives its popup (Popover's, while it traps focus).

import type { PopupBehavior, PopupAnswers } from "./popup-types.js";

/**
 * The answers a kind's row gives where the kind gives none, for `popup`: what `PopupStore` falls
 * back to.
 */
export function createRowAnswers(
	behavior: PopupBehavior,
	popup: { readonly open: boolean; readonly mounted: boolean },
): Required<Omit<PopupAnswers, "dismissProps">> {
	const hover = behavior.hover !== undefined;
	return {
		focusManagerDisabled: () => !behavior.restoreFocus || !popup.mounted,
		focusManagerModal: () => false,
		closeOnFocusOut: () => true,
		anchoredScrollLockEnabled: () => false,
		hoverPopupEnabled: () => hover,
		positionerIgnoresPointer: () =>
			!popup.open && behavior.positioner?.passesPointerWhileClosed === true,
		closeDelay: () => 0,
		dismissBubbles: () => undefined,
		triggerHoverEnabled: () => hover,
		hasTriggerFocusGuards: () => behavior.trigger?.focusGuards === true,
		disabled: () => false,
	};
}
