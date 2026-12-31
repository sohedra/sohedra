import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { type FocusManagerOptions, useFocusManager } from "../focus/index.js";
import { useHoverPopup } from "../hover/index.js";
import { type OpenTUITypes, usePlatform } from "../kernel/index.js";
import type { PopupElement } from "./popup-types.js";

/**
 * The popup element's work: hands the element to the popup's store, reports that its opening is done,
 * and moves focus. Call once while the Popup part initialises.
 */
export function usePopupElement(
	popup: PopupView<OpenTUITypes>,
	options: () => FocusManagerOptions = () => ({ initialFocus: undefined, finalFocus: undefined }),
): PopupElement {
	const platform = usePlatform();
	// Read once: a popup kind's behavior never changes.
	const { behavior } = popup;
	if (behavior.restoreFocus !== undefined) {
		useFocusManager(popup, options);
	}
	if (behavior.hover) {
		useHoverPopup(popup, () => ({
			enabled: popup.hoverPopupEnabled,
			closeDelay: popup.closeDelay,
		}));
	}
	// A terminal has no opening animations: a popup is open a frame after it mounts.
	$effect(() => {
		if (!popup.open || !popup.mounted) return;
		return platform.scheduler.frame(popup.completeOpen);
	});

	return {
		attach(element: OpenTUIElement) {
			popup.setPopupElement(element);
			return () => popup.setPopupElement(null);
		},
	};
}
