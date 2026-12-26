import type { MouseEvent } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { PressAndHold } from "@sohedra/primitives-core/foundation/press";

import type { Props } from "../kernel/index.js";
import type { PressAndHoldOptions } from "./press-types.js";

/**
 * Reports a button's mouse to its press-and-hold gesture; the press itself is the part's. A hold
 * pauses while the mouse is off the button, and stops when the button becomes disabled or goes.
 */
export function usePressAndHold<E>(
	pressAndHold: PressAndHold<E>,
	options: () => PressAndHoldOptions,
	fixed: {
		/** The gesture's input for a mouse event (a hold resumed by the mouse coming back). */
		readonly wrap: (event: MouseEvent) => E;
	},
): { readonly props: Props } {
	// OpenTUI says that the mouse is over the button after the press that brought it there, too.
	let isAway = false;
	function onMouseOut() {
		isAway = true;
		pressAndHold.mouseLeave();
	}
	function onMouseOver(event: MouseEvent) {
		if (isAway && !options().disabled) pressAndHold.mouseEnter(fixed.wrap(event));
		isAway = false;
	}

	// A hold stops when its button becomes disabled.
	watch(
		() => options().disabled,
		(disabled) => {
			if (disabled) pressAndHold.cancel();
		},
	);
	// A hold never outlives its button.
	$effect(() => pressAndHold.dispose);

	return { props: { onMouseOver, onMouseOut } };
}
