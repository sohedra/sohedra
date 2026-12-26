import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { PressAndHold } from "@sohedra/primitives-core/foundation/press";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import { lynxPlatform, type Props } from "../kernel/index.js";
import type { PressAndHoldOptions } from "./press-types.js";

/** How long after a release its tap still belongs to it. A screen reader's tap has no touch. */
const TAP_AFTER_RELEASE = 300;

/** Where the finger is. */
function pressOf({ touches, changedTouches }: LynxTouchEvent) {
	const touch = touches[0] ?? changedTouches[0];
	return { pointerType: "touch", x: touch?.pageX ?? 0, y: touch?.pageY ?? 0 } as const;
}

/**
 * Reports a button's touches to its press-and-hold gesture. `press` starts it, as the part's store
 * decides. A hold stops when the button becomes disabled or goes.
 */
export function usePressAndHold<E>(
	pressAndHold: PressAndHold<E>,
	options: () => PressAndHoldOptions,
	fixed: {
		readonly press: (event: LynxTouchEvent, press: ReturnType<typeof pressOf>) => void;
		readonly release: (event: LynxTouchEvent) => void;
	},
): { readonly props: Props } {
	let forget: (() => void) | undefined;

	function ontouchstart(event: LynxTouchEvent) {
		forget?.();
		pressAndHold.touchStart();
		fixed.press(event, pressOf(event));
	}
	function ontouchmove(event: LynxTouchEvent) {
		if (!options().disabled) pressAndHold.pointerMove(pressOf(event));
	}
	function ontouchend(event: LynxTouchEvent) {
		pressAndHold.touchEnd();
		pressAndHold.pointerUp("touch");
		fixed.release(event);
		forget = lynxPlatform.scheduler.timeout(pressAndHold.cancel, TAP_AFTER_RELEASE);
	}

	// A hold stops when its button becomes disabled.
	watch(
		() => options().disabled,
		(disabled) => {
			if (disabled) pressAndHold.cancel();
		},
	);
	// A hold never outlives its button.
	$effect(() => () => {
		forget?.();
		pressAndHold.dispose();
	});

	return { props: { ontouchstart, ontouchmove, ontouchend, ontouchcancel: ontouchend } };
}
