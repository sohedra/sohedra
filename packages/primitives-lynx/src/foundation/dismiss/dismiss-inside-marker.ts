import { lynxPlatform, type Props } from "../kernel/index.js";
import type { NestedPopupView } from "./dismiss-types.js";

/**
 * For the layer of a popup nested in others: a tap anywhere in it, such as on the popup's own backdrop,
 * isn't outside those around it, whose elements the layer isn't in. The popup itself may close by it.
 */
export function markAncestorsInside(popup: NestedPopupView): Props {
	return {
		ontapcapture() {
			const { tree, nodeId } = popup;
			const around = tree?.ancestors(nodeId).filter(({ context }) => context) ?? [];
			for (const { id } of around) {
				tree?.markInside(id);
			}
			lynxPlatform.scheduler.timeout(() => {
				for (const { id } of around) {
					tree?.clearInside(id);
				}
			}, 0);
		},
	};
}
