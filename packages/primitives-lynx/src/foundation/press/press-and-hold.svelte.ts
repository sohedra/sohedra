import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { PointerPress, PressAndHold } from "@sohedra/primitives-core/foundation/press";
import type { LynxMouseEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

import { isPhone, lynxPlatform, type Props } from "../kernel/index.js";
import { useMousePress } from "./press-mouse.svelte.js";
import type { PressAndHoldOptions, PressAndHoldWiring } from "./press-types.js";

/** How long after a release its tap still belongs to it. A screen reader's tap has no touch. */
const TAP_AFTER_RELEASE = 300;

/** Where the finger or the mouse is. */
function pressOf(event: LynxTouchEvent | LynxMouseEvent): PointerPress {
	if (!("touches" in event)) return { pointerType: "mouse", x: event.pageX, y: event.pageY };
	const touch = event.touches[0] ?? event.changedTouches[0];
	return { pointerType: "touch", x: touch?.pageX ?? 0, y: touch?.pageY ?? 0 };
}

/**
 * Reports a button's touches, and the mouse on a desktop, to its press-and-hold gesture. `press` starts it,
 * as the part's store decides. A mouse's hold pauses while it is off the button. A hold stops when the
 * button becomes disabled or goes.
 */
export function usePressAndHold<E>(
	pressAndHold: PressAndHold<E>,
	options: () => PressAndHoldOptions,
	fixed: {
		readonly press: (event: LynxTouchEvent | LynxMouseEvent, press: PointerPress) => void;
		readonly release: (event: LynxTouchEvent | LynxMouseEvent) => void;
		/** The gesture's input for a mouse that comes back onto the button. */
		readonly wrap: (event: LynxMouseEvent) => E;
	},
): PressAndHoldWiring {
	let forget: (() => void) | undefined;
	let isMousePress = false;

	function start(event: LynxTouchEvent | LynxMouseEvent) {
		forget?.();
		const press = pressOf(event);
		isMousePress = press.pointerType === "mouse";
		fixed.press(event, press);
	}
	function end(event: LynxTouchEvent | LynxMouseEvent) {
		fixed.release(event);
		forget = lynxPlatform.scheduler.timeout(() => {
			isMousePress = false;
			pressAndHold.cancel();
		}, TAP_AFTER_RELEASE);
	}

	function ontouchstart(event: LynxTouchEvent) {
		pressAndHold.touchStart();
		start(event);
	}
	function ontouchmove(event: LynxTouchEvent) {
		if (!options().disabled) {
			pressAndHold.pointerMove(pressOf(event));
		}
	}
	function ontouchend(event: LynxTouchEvent) {
		pressAndHold.touchEnd();
		pressAndHold.pointerUp("touch");
		end(event);
	}
	const mouse = useMousePress({ start, move() {}, end });
	const hover: Props = isPhone()
		? {}
		: {
				onmouseenter(event: LynxMouseEvent) {
					if (!options().disabled) {
						pressAndHold.mouseEnter(fixed.wrap(event));
					}
				},
				onmouseleave: pressAndHold.mouseLeave,
			};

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
	$effect(() => () => {
		forget?.();
		pressAndHold.dispose();
	});

	return {
		props: {
			ontouchstart,
			ontouchmove,
			ontouchend,
			ontouchcancel: ontouchend,
			...mouse,
			...hover,
		},
		get isMousePress() {
			return isMousePress;
		},
	};
}
