import type { FieldControlLink } from "@sohedra/primitives-core/foundation/form";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";

import type { WebTypes } from "../kernel/index.js";

/**
 * The element a form focuses: the field's control element, holding the field's focused state
 * while focused and enabled. Disabling or unmounting it moves focus without a `blur`, so it lets
 * go then; it claims the state at mount for a control focused before hydration (autofocus).
 */
export function attachFocusTarget(link: FieldControlLink<WebTypes>): Attachment<HTMLElement> {
	return (element) => {
		const releaseElement = link.attachElement(element);
		// Holds the field's focused state for the focused element while it is enabled.
		watch(
			() => link.disabled,
			() => {
				const root = element.getRootNode() as Document | ShadowRoot;
				if (root.activeElement === element) {
					link.focus();
				}
				return link.releaseFocus;
			},
		);
		return releaseElement;
	};
}
