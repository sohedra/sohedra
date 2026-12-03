import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { PressAndHold } from "@sohedra/primitives-core/foundation/press";
import type { MouseEventHandler, PointerEventHandler, TouchEventHandler } from "svelte/elements";

import { getPointerType, type Props } from "../kernel/index.js";

/** What `usePressAndHold` reads, from the part's options function. */
export interface PressAndHoldOptions {
	/** Whether the button ignores presses: a running hold stops when it becomes disabled. */
	readonly disabled: boolean;
}

/**
 * Reports a button's pointer, touch and mouse input to its press-and-hold gesture. The press itself
 * (`pointerdown`) is the part's: it calls `pressAndHold.pointerDown` and prevents a mouse press's
 * default. Returns the button's touch, pointer and mouse handlers. A hold stops when the button
 * becomes disabled or unmounts.
 */
export function usePressAndHold<E>(
	pressAndHold: PressAndHold<E>,
	options: () => PressAndHoldOptions,
	fixed: {
		/** The gesture's input for a native event (a hold resumed by the mouse re-entering). */
		readonly wrap: (event: MouseEvent) => E;
	},
): { readonly props: Props } {
	const ontouchstart: TouchEventHandler<HTMLElement> = () => pressAndHold.touchStart();
	const ontouchend: TouchEventHandler<HTMLElement> = () => pressAndHold.touchEnd();
	const onpointerup: PointerEventHandler<HTMLElement> = (event) =>
		pressAndHold.pointerUp(getPointerType(event));
	const onpointermove: PointerEventHandler<HTMLElement> = (event) => {
		if (options().disabled) {
			return;
		}
		pressAndHold.pointerMove({
			pointerType: getPointerType(event),
			x: event.clientX,
			y: event.clientY,
		});
	};
	const onmouseenter: MouseEventHandler<HTMLElement> = (event) => {
		if (event.defaultPrevented || options().disabled) {
			return;
		}
		pressAndHold.mouseEnter(fixed.wrap(event));
	};
	const onmouseleave: MouseEventHandler<HTMLElement> = () => pressAndHold.mouseLeave();
	// A local fallback for the window's `pointerup`, which another window listener may stop first.
	const onmouseup: MouseEventHandler<HTMLElement> = () => pressAndHold.mouseUp();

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
	$effect(() => () => pressAndHold.dispose());

	return {
		props: {
			ontouchstart,
			ontouchend,
			onpointerup,
			onpointermove,
			onmouseenter,
			onmouseleave,
			onmouseup,
		},
	};
}
