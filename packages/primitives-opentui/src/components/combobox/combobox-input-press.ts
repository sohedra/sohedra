import type { MouseEvent } from "@opentui/core";
// A press on a part around Combobox.Input (the input group, the chips): it focuses the input and opens the
// popup, unless it landed on one of the controls inside.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { elementOf } from "@sohedra/svelte-opentui";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";
import { chipButtons } from "./combobox-marks.js";

/** A press on a part around the input: focuses the input and, with `openOnInputClick`, opens the popup. */
export function pressAroundInput(combobox: ComboboxStore<OpenTUITypes>, event: MouseEvent): void {
	const { input, trigger, clear } = combobox.elements;
	if (event.button !== 0) return;
	const target = elementOf(event.target);
	const isOnControl = [input, trigger, clear].some((control) => control?.contains(target));
	if (isOnControl || (target && chipButtons.around(target))) return;
	event.preventDefault();
	combobox.inputEditing.pressAround(event, () => {
		if (input) input.focus();
	});
}
