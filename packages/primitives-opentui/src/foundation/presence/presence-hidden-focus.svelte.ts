import type { Renderable } from "@opentui/core";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { isWithin } from "../kernel/index.js";

/**
 * Takes focus from what is in `element` while that is hidden, as a browser does: OpenTUI leaves a
 * hidden box the keys. Call it once, while the part initialises.
 */
export function useHiddenFocus(
	hidden: () => boolean,
	element: () => OpenTUIElement | null | undefined,
): void {
	const renderer = useRenderer();
	$effect(() => {
		// Boundary: a part is a box, which has its renderable once attached.
		const box = element()?.renderable as Renderable | null | undefined;
		if (!hidden() || !box) return;
		const focused = renderer.currentFocusedRenderable;
		if (isWithin(focused, box)) {
			focused?.blur();
		}
	});
}
