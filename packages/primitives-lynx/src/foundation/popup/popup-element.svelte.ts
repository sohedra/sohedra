import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { lynxPlatform, type LynxTypes } from "../kernel/index.js";
import type { PopupElement } from "./popup-types.js";

/**
 * The popup element's work: hands the element to the popup's store, and reports that its opening is
 * done. Call once while the Popup part initialises.
 */
export function usePopupElement(popup: PopupView<LynxTypes>): PopupElement {
	// No opening animations yet: a popup is open a frame after it mounts.
	$effect(() => {
		if (!popup.open || !popup.mounted) return;
		return lynxPlatform.scheduler.frame(popup.completeOpen);
	});

	return {
		attach(element: LynxElement) {
			popup.setPopupElement(element);
			return () => popup.setPopupElement(null);
		},
	};
}
