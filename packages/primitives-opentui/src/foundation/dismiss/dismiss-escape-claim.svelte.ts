import type { KeyEvent } from "@opentui/core";
import { claimLayer, nextLayer } from "@sohedra/primitives-core/foundation/dismiss";
import { useRenderer } from "@sohedra/svelte-opentui";

/**
 * While `isNeeded`, Escape is the focused part's: the popups around it, which hear the app's keys first,
 * leave it alone. Call it while the part starts.
 */
export function useEscapeClaim(isNeeded: () => boolean): void {
	const renderer = useRenderer();
	const needed = $derived(isNeeded());
	// The claim on each key in the app, made before any popup answers it.
	$effect(() => {
		if (!needed) return;
		const layer = nextLayer();
		const claim = (key: KeyEvent) => {
			if (key.name === "escape") {
				claimLayer(key, layer);
			}
		};
		renderer.keyInput.prependListener("keypress", claim);
		return () => void renderer.keyInput.off("keypress", claim);
	});
}
