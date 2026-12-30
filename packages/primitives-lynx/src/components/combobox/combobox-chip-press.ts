import type { PressEvent } from "../../foundation/button/index.js";
import { type Props, sameEvent } from "../../foundation/kernel/index.js";

/** The tap or key that Combobox.ChipRemove used last. */
let used: PressEvent | null = null;

/** The tap a chip let on to Combobox.Chips last: its app didn't stop it. */
let letOn: PressEvent | null = null;

/** A chip lets the tap `event` on to Combobox.Chips, which hears a copy of it. */
export function letChipPressOn(event: PressEvent): void {
	letOn = sameEvent(event);
}

/** Whether the chip that was tapped let `event` on. */
export function isChipPressLetOn(event: PressEvent): boolean {
	return letOn === sameEvent(event);
}

/** Combobox.ChipRemove used the tap or key `event`, which the parts around it leave alone. */
export function takeRemovePress(event: PressEvent): void {
	used = sameEvent(event);
}

/**
 * For a part around Combobox.ChipRemove, as its `after`: its handlers don't run for a press that the button
 * used, as on the web. Lynx can't stop a tap or key once it is on its way.
 */
export function withoutRemovePress(merged: Props): Props {
	const props = { ...merged };
	for (const name of ["ontap", "oncatchtap", "onkeydown"]) {
		const handler = merged[name];
		if (typeof handler !== "function") continue;
		props[name] = (event: PressEvent) => {
			if (used !== sameEvent(event)) {
				handler(event);
			}
		};
	}
	return props;
}
