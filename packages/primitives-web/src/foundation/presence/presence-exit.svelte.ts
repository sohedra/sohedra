import type { Presence } from "@sohedra/primitives-core/foundation/presence";
import { getAbortSignal, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import { waitForAnimations } from "./presence-animations.js";

/**
 * On a part that animates out before it unmounts: completes `presence` once the element's exit
 * animations finish. Reopening before then aborts the wait.
 */
export function attachPresenceExit(presence: Presence): Attachment<HTMLElement> {
	return (element) => {
		// Waits for the exit animations of a closed element, then unmounts it.
		$effect(() => {
			if (presence.open) {
				return;
			}
			const signal = getAbortSignal();
			// With animations off, `waitForAnimations` calls back at once, inside this effect.
			untrack(() => waitForAnimations(element, { signal }, presence.complete));
		});
	};
}
