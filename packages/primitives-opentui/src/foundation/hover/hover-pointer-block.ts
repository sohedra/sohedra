import type { MouseEvent } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { HeldArrival, MouseWay } from "./hover-types.js";

/** The ways the mouse is on now. */
const ways = new Set<MouseWay>();
/** What the elements under the mouse's last event would have done, had it not only crossed them. */
let held: HeldArrival | null = null;

function wayAcross(element: OpenTUIElement | null): MouseWay | undefined {
	return [...ways].find(({ ends }) => !ends().some((end) => end?.contains(element)));
}

/**
 * Leaves the mouse to the elements `ends` tells of and what is in them, while it travels between those:
 * what it crosses doesn't react. If the way ends on one of the others, that one reacts then.
 */
export function blockMouse(ends: MouseWay["ends"]): { dispose(): void } {
	const way: MouseWay = { ends };
	ways.add(way);
	return {
		dispose() {
			ways.delete(way);
			// Later, as what ended the way may still have its popup to close, or be the mouse's next event.
			queueMicrotask(() => {
				if (held?.way !== way) return;
				const { runs } = held;
				held = null;
				for (const run of runs) {
					run();
				}
			});
		},
	};
}

/** The app's root heard `event`, after every element under the mouse: what an earlier one held is over. */
export function mouseMoved(event: MouseEvent): void {
	if (held?.event !== event) {
		held = null;
	}
}

/** Whether the mouse only crosses `element`, on its way to a popup that lies elsewhere. */
export function isMouseCrossing(element: OpenTUIElement | null): boolean {
	return wayAcross(element) !== undefined;
}

/** Runs `run`, what `element` does for the mouse at `event`; while it only crosses, once it stays there. */
export function onMouseArrival(
	element: OpenTUIElement | null,
	event: MouseEvent,
	run: () => void,
): void {
	const way = wayAcross(element);
	if (!way) {
		run();
	} else if (held?.event === event) {
		held.runs.push(run);
	} else {
		held = { way, event, runs: [run] };
	}
}
