import type { MouseEvent } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { PressAndHold } from "@sohedra/primitives-core/foundation/press";
import { useRenderer } from "@sohedra/svelte-opentui";

import { captureMouse, isMouseOver, isPressPrevented, type Props } from "../kernel/index.js";
import type { PressAndHoldOptions } from "./press-types.js";

/**
 * Reports a button's mouse to its press-and-hold gesture. `press` starts it, as the part's store
 * decides. A hold pauses while the mouse is off the button, and stops when the button becomes disabled
 * or goes.
 */
export function usePressAndHold<E>(
	pressAndHold: PressAndHold<E>,
	options: () => PressAndHoldOptions,
	fixed: {
		readonly press: (event: MouseEvent) => void;
		readonly release: (event: MouseEvent) => void;
		/** The gesture's input for a mouse event (a hold resumed by the mouse coming back). */
		readonly wrap: (event: MouseEvent) => E;
	},
): { readonly props: Props } {
	const renderer = useRenderer();
	let isInside = false;

	function onMouseDown(event: MouseEvent) {
		if (event.button !== 0 || isPressPrevented(event)) return;
		// Focus stays where the part puts it.
		event.preventDefault();
		captureMouse(renderer, event);
		isInside = true;
		fixed.press(event);
	}
	function onMouseDrag(event: MouseEvent) {
		const wasInside = isInside;
		isInside = isMouseOver(event);
		if (isInside === wasInside || options().disabled) return;
		if (isInside) {
			pressAndHold.mouseEnter(fixed.wrap(event));
		} else {
			pressAndHold.mouseLeave();
		}
	}

	// A hold stops when its button becomes disabled.
	watch(
		() => options().disabled,
		(disabled) => {
			if (disabled) {
				pressAndHold.cancel();
			}
		},
	);
	// A hold never outlives its button.
	$effect(() => pressAndHold.dispose);

	return { props: { onMouseDown, onMouseDrag, onMouseUp: fixed.release } };
}
