import type { FieldControlLink, FocusHolder } from "@sohedra/primitives-core/foundation/form";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";

import { treeRoot, type WebTypes } from "../kernel/index.js";

/**
 * The focus-target half of a control in a field: the element a form focuses, holding the field's
 * focused state for `holder` (the link, or a part sharing it: a slider's thumb) while focused and
 * enabled. Disabling or unmounting it moves focus without a `blur`, so it lets go then; it claims
 * the state at mount for a control focused before hydration (autofocus).
 */
export function attachFocusTarget(
	link: FieldControlLink<WebTypes>,
	holder: FocusHolder = link,
): Attachment<HTMLElement> {
	return (element) => {
		const releaseElement = link.attachElement(element);
		// Holds the field's focused state for the focused element while it is enabled.
		watch(
			() => link.canFocus(holder),
			() => {
				if (treeRoot(element)?.activeElement === element) {
					link.focus(holder);
				}
				return () => link.releaseFocus(holder);
			},
		);
		return releaseElement;
	};
}
