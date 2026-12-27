// A press on a part around Combobox.Input (the input group, the chips): it focuses the input and opens the
// popup, unless it landed on one of the controls inside.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
import { chipButtons } from "./combobox-marks.js";

/** A press on a part around the input: focuses the input and, with `openOnInputClick`, opens the popup. */
export function pressAroundInput(combobox: ComboboxStore<LynxTypes>, event: LynxTouchEvent): void {
	const { input, trigger, clear } = combobox.elements;
	const { target } = event;
	// A phone has drawn by now what the tap changed: a control that went with it had the tap to itself.
	if (!event.currentTarget.contains(target)) return;
	const isOnControl = [input, trigger, clear].some((control) => control?.contains(target));
	if (isOnControl || (target && chipButtons.around(target))) return;
	combobox.inputEditing.pressAround(event, () => {
		if (input) lynxPlatform.focus.focus(input);
	});
}
