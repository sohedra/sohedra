import type { Presence } from "@sohedra/primitives-core/foundation/presence";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { attachmentProps } from "../kernel/index.js";
import { useAnimations } from "./presence-animations.js";
import type { PresenceExit } from "./presence-types.js";

/**
 * For a part that animates out before it unmounts: completes `presence` once the element's exit
 * animations finish. Reopening before then ends the wait. Call it once, while the part initialises.
 */
export function usePresenceExit(presence: Presence): PresenceExit {
	const animations = useAnimations();
	return {
		props: {
			...animations.props,
			...attachmentProps((element: LynxElement) => {
				// Waits for the exit animations of a closed element, then unmounts it.
				$effect(() => {
					if (presence.open) return;
					return animations.wait(element, presence.complete);
				});
			}),
		},
	};
}
