import type { FieldControlLink, FocusHolder } from "@sohedra/primitives-core/foundation/form";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { LynxTypes } from "../kernel/index.js";

/**
 * The focus-target half of a control in a field: the element a form focuses. Disabling or unmounting
 * it says no blur, so `holder` (the link, or a part sharing it) lets go of the field's focused state
 * then.
 */
export function attachFocusTarget(
	link: FieldControlLink<LynxTypes>,
	holder: FocusHolder = link,
): (element: LynxElement) => () => void {
	return (element) => {
		const releaseElement = link.attachElement(element);
		// The field's focused state goes with the control's.
		watch(
			() => link.canFocus(holder),
			() => () => link.releaseFocus(holder),
		);
		return releaseElement;
	};
}
