import type { PopupView } from "@sohedra/primitives-core/foundation/popup";

import { lynxPlatform, type LynxTypes } from "../kernel/index.js";

/**
 * Unmounts a closed popup, unless `preventUnmountOnClose()` was called. Call once while the Root
 * initialises.
 */
export function usePopupUnmount(popup: PopupView<LynxTypes>): void {
	// No exit animations yet: a closed popup unmounts a frame later.
	$effect(() => {
		if (!popup.awaitingUnmount) return;
		return lynxPlatform.scheduler.frame(popup.unmount);
	});
}
