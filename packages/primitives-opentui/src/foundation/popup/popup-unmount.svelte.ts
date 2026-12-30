import type { PopupView } from "@sohedra/primitives-core/foundation/popup";

import { type OpenTUITypes, usePlatform } from "../kernel/index.js";

/**
 * Unmounts a closed popup, unless `preventUnmountOnClose()` was called. Call once while the Root
 * initialises.
 */
export function usePopupUnmount(popup: PopupView<OpenTUITypes>): void {
	const platform = usePlatform();
	// A terminal has no exit animations: a closed popup unmounts a frame later.
	$effect(() => {
		if (!popup.awaitingUnmount) return;
		return platform.scheduler.frame(popup.unmount);
	});
}
