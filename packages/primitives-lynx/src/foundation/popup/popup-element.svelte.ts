import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { useFocusManager } from "../focus/index.js";
import {
	attachmentProps,
	isPhone,
	type LynxTypes,
	type Props,
	useFocusRecord,
} from "../kernel/index.js";
import { ModalPopupContext } from "../popup-base/index.js";
import { useAnimations } from "../presence/index.js";
import type { PopupElement, PopupElementOptions } from "./popup-types.js";

/**
 * The popup element's work: hands the element to the popup's store, reports that its opening is done,
 * unmounts it once closed, each after the element's animations, and moves focus. Call once while the
 * Popup part initialises.
 */
export function usePopupElement(
	popup: PopupView<LynxTypes>,
	options: () => PopupElementOptions,
): PopupElement {
	const animations = useAnimations();
	useFocusManager(popup, options);
	// A popup inside a modal one holds the screen reader too, or the modal one would keep it out.
	const around = ModalPopupContext.getOr(null);
	const isModal = $derived(popup.focusManagerModal || (around?.isModal ?? false));
	ModalPopupContext.set({
		get isModal() {
			return isModal;
		},
	});

	// On a desktop the popup takes the focus itself, or a key would still press the trigger.
	const focus: Props = isPhone() ? {} : { focusable: true, ...useFocusRecord().props };

	const attachments = attachmentProps((element: LynxElement) => {
		popup.setPopupElement(element);
		// Once the popup has left its starting style, waits for the opening animations.
		$effect(() => {
			if (!popup.open || !popup.mounted || popup.transitionStatus === "starting") return;
			if (options().isHeld) return;
			return animations.wait(element, popup.completeOpen);
		});
		// Waits for the exit animations of a closed popup, unless `preventUnmountOnClose()` was
		// called, then unmounts it.
		$effect(() => {
			if (!popup.awaitingUnmount) return;
			return animations.wait(element, popup.unmount);
		});
		return () => popup.setPopupElement(null);
	});

	return {
		get props() {
			return {
				...animations.props,
				...focus,
				...attachments,
				"accessibility-exclusive-focus": (popup.open && isModal) || undefined,
			};
		},
	};
}
