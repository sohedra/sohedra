import type { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";
import { untrack } from "svelte";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/**
 * A collapsible's panel in the terminal (Collapsible.Panel, Accordion.Panel): it has no animations,
 * so an open and a close finish at once.
 */
export function useCollapsiblePanelMotion(panel: CollapsiblePanelStore<OpenTUITypes>): void {
	const collapsible = panel.root;
	// Each open and close skips its motion.
	$effect(() => {
		// Each phase of an open or a close, which the store reads untracked below.
		void [collapsible.open, collapsible.mounted, collapsible.transitionStatus];
		untrack(panel.skipMotion);
	});
}
