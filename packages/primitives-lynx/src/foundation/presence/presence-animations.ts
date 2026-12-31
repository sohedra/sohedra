import type { LynxElement } from "@sohedra/svelte-lynx";

import { lynxPlatform } from "../kernel/index.js";
import type { AnimationEvent, ElementAnimations } from "./presence-types.js";

/** How long a wait lasts at most, for an animation that never ends or whose end Lynx loses. */
const LONGEST_WAIT = 5000;

/**
 * The transitions and keyframe animations of one element, which Lynx tells of by events on that
 * element alone. It has no list of them to ask for, nor says that an update started none. But it
 * answers a question for the element's box only after it told of every start: by at least 19 ms in 112
 * runs on Android with Lynx 4.3, idle and busy, where a start took up to 249 ms. One with a delay
 * starts when the delay is over, so a wait doesn't know of it: pause inside the keyframes instead.
 */
export function useAnimations(): ElementAnimations {
	/** What runs, by name. */
	const running = new Set<string>();
	let settled: (() => void) | null = null;

	const nameOf = ({ params }: AnimationEvent) =>
		`${params.animation_type} ${params.animation_name}`;
	const started = (event: AnimationEvent) => {
		running.add(nameOf(event));
	};
	const ended = (event: AnimationEvent) => {
		running.delete(nameOf(event));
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
			// The ones from before this update aren't waited for.
			running.clear();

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
				if (isTold && running.size === 0) {
					finish();
				}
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
