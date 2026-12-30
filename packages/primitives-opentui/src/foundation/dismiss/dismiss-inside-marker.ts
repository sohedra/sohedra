import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";

import { type OpenTUITypes, usePlatform } from "../kernel/index.js";

/**
 * For what a popup nested in others puts around itself, such as its backdrop: a press there isn't outside
 * those others. The popup itself may close by it. Call it once while the Portal starts.
 */
export function useAncestorsInsideMarker(popup: DismissPopupView<OpenTUITypes>) {
	const { scheduler } = usePlatform();
	return {
		onMouseDown() {
			const { tree, nodeId } = popup;
			const around = tree?.ancestors(nodeId).filter(({ context }) => context) ?? [];
			for (const { id } of around) {
				tree?.markInside(id);
			}
			scheduler.timeout(() => {
				for (const { id } of around) {
					tree?.clearInside(id);
				}
			}, 0);
		},
	};
}
