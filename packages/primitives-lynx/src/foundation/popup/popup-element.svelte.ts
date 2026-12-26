import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { attachmentProps, type LynxTypes } from "../kernel/index.js";
import { useAnimations } from "../presence/index.js";
import type { PopupElement } from "./popup-types.js";

/**
 * The popup element's work: hands the element to the popup's store, reports that its opening is done,
 * and unmounts it once closed, each after the element's animations. Call once while the Popup part
 * initialises.
 */
export function usePopupElement(popup: PopupView<LynxTypes>): PopupElement {
	const animations = useAnimations();

	return {
		props: {
			...animations.props,
			...attachmentProps((element: LynxElement) => {
				popup.setPopupElement(element);
				// Once the popup has left its starting style, waits for the opening animations.
				$effect(() => {
					if (!popup.open || !popup.mounted || popup.transitionStatus === "starting") return;
					return animations.wait(element, popup.completeOpen);
				});
				// Waits for the exit animations of a closed popup, unless `preventUnmountOnClose()` was
				// called, then unmounts it.
				$effect(() => {
					if (!popup.awaitingUnmount) return;
					return animations.wait(element, popup.unmount);
				});
				return () => popup.setPopupElement(null);
			}),
		},
	};
}
