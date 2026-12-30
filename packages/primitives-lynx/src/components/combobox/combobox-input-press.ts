import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import { isOnPressable } from "../../foundation/button/index.js";
import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";

/**
 * A press on a part around the input: focuses the input and, with `openOnInputClick`, opens the popup. The
 * controls in the part keep a press on them.
 */
export function pressAroundInput(combobox: ComboboxStore<LynxTypes>, event: LynxTouchEvent): void {
	const { input } = combobox.elements;
	const { target, currentTarget: around } = event;
	// A phone has drawn by now what the tap changed: a control that went with it had the tap to itself.
	if (!around?.contains(target)) return;
	if (input?.contains(target) || isOnPressable(around, target)) return;
	combobox.inputEditing.pressAround(event, () => {
		if (input) {
			lynxPlatform.focus.focus(input);
		}
	});
}
