// A press on the web on a part around Combobox.Input (the input group, the chips): it focuses the
// input and opens the popup, unless it landed on something interactive inside.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";

import {
	createChangeEventDetails,
	getTarget,
	isElement,
	isHTMLElement,
	isInteractiveElement,
	type WebTypes,
} from "../../foundation/kernel/index.js";

/**
 * A `mousedown` on a part around the input: focuses the input and, with `openOnInputClick`,
 * opens the popup. `ignore` names targets inside the part that keep the press (the chips).
 */
export function pressAroundInput(
	combobox: ComboboxStore<WebTypes>,
	event: MouseEvent & { currentTarget: HTMLElement; sohedraHandlerPrevented?: boolean },
	ignore?: (target: Element | null) => boolean,
): void {
	if (event.sohedraHandlerPrevented) {
		return;
	}
	const target = getTarget(event);
	const element = isElement(target) ? target : null;
	if (
		element !== event.currentTarget &&
		(ignore?.(element) || isInteractiveElement(element, event.currentTarget))
	) {
		return;
	}
	event.preventDefault();
	untrack(() => {
		if (combobox.disabled) {
			return;
		}
		const input = combobox.elements.input;
		if (isHTMLElement(input)) {
			input.focus();
		}
		if (combobox.openOnInputClick) {
			combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.inputPress, event));
		}
	});
}
