import type { FieldControlLink, FocusHolder } from "@sohedra/primitives-core/foundation/form";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../kernel/index.js";

/**
 * The focus-target half of a control in a field: the element a form focuses. Disabling or unmounting
 * it says no blur, so `holder` (the link, or a part sharing it) lets go of the field's focused state
 * then.
 */
export function attachFocusTarget(
	link: FieldControlLink<OpenTUITypes>,
	holder: FocusHolder = link,
): (element: OpenTUIElement) => () => void {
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
