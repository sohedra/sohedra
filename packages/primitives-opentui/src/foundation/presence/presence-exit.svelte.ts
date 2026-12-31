import type { Presence } from "@sohedra/primitives-core/foundation/presence";

/**
 * For a part that would animate out before it unmounts: a terminal has no animations, so `presence`
 * completes at once. Call it once, while the part initialises.
 */
export function usePresenceExit(presence: Presence): void {
	// A closed part unmounts at once.
	$effect(() => {
		if (!presence.open) {
			presence.complete();
		}
	});
}
