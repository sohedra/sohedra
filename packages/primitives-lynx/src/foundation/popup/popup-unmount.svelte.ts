import type { PopupView } from "@sohedra/primitives-core/foundation/popup";

import { lynxPlatform, type LynxTypes } from "../kernel/index.js";

/**
 * Unmounts a closed popup that has no Popup element, whose animations the element itself waits for.
 * Call once while the Root initialises.
 */
export function usePopupUnmount(popup: PopupView<LynxTypes>): void {
	// A closed popup without an element has nothing to wait for: it unmounts a frame later.
	$effect(() => {
		if (!popup.awaitingUnmount || popup.popupElement !== null) return;
		return lynxPlatform.scheduler.frame(popup.unmount);
	});
}
