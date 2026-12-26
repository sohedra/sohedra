import type { LynxElement } from "@sohedra/svelte-lynx";

import { lynxPlatform } from "../kernel/index.js";
import type { ElementAnimations } from "./presence-types.js";

/** How long a wait lasts at most, for an animation that never ends or whose end Lynx loses. */
const LONGEST_WAIT = 5000;

/**
 * The transitions and keyframe animations of one element, which Lynx tells of by events on that
 * element alone. It has no list of them to ask for, nor says that an update started none. But it
 * answers a question for the element's box only after it told of every start: by at least 19 ms in 112
 * runs on Android with Lynx 4.3, idle and busy, where a start took up to 249 ms.
 */
export function useAnimations(): ElementAnimations {
	let running = 0;
	let settled: (() => void) | null = null;

	const started = () => {
		running += 1;
	};
	const ended = () => {
		running = Math.max(running - 1, 0);
		settled?.();
	};

	return {
		props: {
			ontransitionstart: started,
			ontransitionend: ended,
			ontransitioncancel: ended,
			onanimationstart: started,
			onanimationend: ended,
			onanimationcancel: ended,
		},
		wait(element: LynxElement, done: () => void) {
			const { scheduler } = lynxPlatform;
			let isTold = false;
			let isOver = false;
			// Of the ones from before this update, Lynx may not say that they ended.
			running = 0;

			const finish = () => {
				if (isOver) return;
				stop();
				done();
			};
			const cancelLongest = scheduler.timeout(finish, LONGEST_WAIT);
			let cancelFrame: (() => void) | undefined;
			function stop() {
				isOver = true;
				settled = null;
				cancelLongest();
				cancelFrame?.();
			}

			settled = () => {
				if (isTold && running === 0) finish();
			};
			const told = () => {
				if (isOver) return;
				// A frame more, for a phone that answers in another order.
				cancelFrame = scheduler.frame(() => {
					isTold = true;
					settled?.();
				});
			};
			element.invoke("boundingClientRect").then(told, told);
			return stop;
		},
	};
}
