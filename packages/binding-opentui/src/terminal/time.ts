import { getTimelineEngine, Timeline } from "@opentui/core";
import type { AnimationTickCallback, AnimationTickOptions, TimelineOptions } from "@opentui/core";
import { flushSync, onMount } from "svelte";
import { toStore } from "svelte/store";

import { useRenderer } from "../app/context.ts";
import { sohedraError } from "../shared/index.ts";

/**
 * Runs `change` right before OpenTUI draws, and shows what it changed in that frame. Not
 * `flushSync(change)`: an error in there would stop Svelte's updates in every app of the process.
 */
function flushed(change: () => void): void {
	try {
		change();
	} finally {
		flushSync();
	}
}

class FlushedTimeline extends Timeline {
	override update(deltaTime: number): void {
		flushed(() => super.update(deltaTime));
	}
}

/**
 * A timeline of OpenTUI that plays while the component is mounted, on the app's own renderer. It
 * starts once the component is mounted, unless `autoplay` is false; the end of the component pauses
 * it for good. Call it while a component starts.
 *
 * ```ts
 * const bar = $state({ width: 0 });
 * useTimeline({ duration: 1000 }).add(bar, { width: 40, duration: 1000, ease: "outQuad" });
 * ```
 */
export function useTimeline(options: TimelineOptions = {}): Timeline {
	const renderer = useRenderer();
	const timeline = new FlushedTimeline(options);
	onMount(() => {
		// An app may start on a renderer that has just been destroyed.
		if (renderer.isDestroyed) return;
		const engine = getTimelineEngine(renderer);
		if (options.autoplay !== false) {
			timeline.play();
		}
		engine.register(timeline);
		return () => {
			try {
				timeline.pause();
			} finally {
				engine.unregister(timeline);
			}
		};
	});
	return timeline;
}

/**
 * Calls `callback` `fps` times a second while the component is mounted, right before OpenTUI draws a
 * frame: the state it sets is in that frame. All the ticks of an app share one clock. Give `fps` as
 * a function to change it later; undefined or 0 pauses the ticks. Call it while a component starts.
 *
 * ```ts
 * let isBusy = $state(true);
 * let step = $state(0);
 * onAnimationTick(() => (isBusy ? 12 : undefined), (_deltaTime, ticks) => (step += ticks));
 * ```
 */
export function onAnimationTick(
	fps: number | (() => number | undefined),
	callback: AnimationTickCallback,
	options?: AnimationTickOptions,
): void {
	const renderer = useRenderer();
	const tick: AnimationTickCallback = (...time) => flushed(() => callback(...time));
	const rate = toStore(typeof fps === "function" ? fps : () => fps);
	onMount(() => {
		let stop: (() => void) | null = null;
		const unsubscribe = rate.subscribe((value) => {
			stop?.();
			stop = null;
			if (value === undefined || value === 0) return;
			if (!(value > 0 && Number.isFinite(value))) throw sohedraError("tick_rate", { fps: value });
			stop = renderer.onAnimationTick(value, tick, options);
		});
		return () => {
			unsubscribe();
			stop?.();
		};
	});
}
