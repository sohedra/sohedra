// Escape on its way through the app: the claim every open popup makes before any answers, and the
// answer. A terminal hands every key to the app's listeners before the focused element.
import type { KeyEvent } from "@opentui/core";
import type { DismissPopupView, EscapeOutcome } from "@sohedra/primitives-core/foundation/dismiss";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";
import type { DismissRootView } from "./dismiss-types.js";

/** Whether `key` is Escape, by the name OpenTUI's parser gives it. */
function isEscape(key: KeyEvent): boolean {
	return key.name === "escape";
}

function applyOutcome(key: KeyEvent, outcome: EscapeOutcome | null): void {
	if (outcome?.preventDefault) {
		key.preventDefault();
	}
	if (outcome?.stopPropagation) {
		key.stopPropagation();
	}
}

/** An Escape on its way: the popup claims it for its layer, so only the one opened last answers. */
export function claimPageEscape(popup: DismissPopupView<OpenTUITypes>, key: KeyEvent): void {
	if (isEscape(key)) {
		popup.dismiss.claimEscape(key);
	}
}

/**
 * An Escape after every claim: closes the popup when it is the highest layer that claimed it. One that its
 * `onOpenChange` lets go on goes to the popup around it that has focus in it, as on the web.
 */
export function closeOnPageEscape(
	popup: DismissRootView,
	key: KeyEvent,
	focused: OpenTUIElement | null,
): void {
	if (!isEscape(key)) return;
	const outcome = popup.dismiss.pageEscape(key);
	applyOutcome(key, outcome);
	// One that lets every Escape on leaves those around it to answer by themselves.
	if (!outcome || outcome.stopPropagation || popup.dismissBubbles.escapeKey) return;
	const around = popup.tree
		?.ancestors(popup.nodeId)
		.find(({ context }) => context?.popupElement?.contains(focused));
	// Boundary: core's tree tells less of a popup than its store, which each node holds.
	const store = around?.context as DismissRootView | undefined;
	if (store) {
		applyOutcome(key, store.dismiss.escape(key));
	}
}
