import { engine } from "@opentui/core";
import type { CliRenderer } from "@opentui/core";

/** The renderers that show an app, the first one first. */
const renderers = new Set<CliRenderer>();

/**
 * OpenTUI's `createTimeline` without a renderer plays on the one that its default engine has. That is
 * the first app's until it ends: with a later one's, the first app's timelines would stop with that.
 */
export function joinDefaultEngine(renderer: CliRenderer): void {
	renderers.add(renderer);
	attachToFirst();
}

/** The last app of `renderer` has ended: the next one's renderer plays what still runs. */
export function leaveDefaultEngine(renderer: CliRenderer): void {
	renderers.delete(renderer);
	attachToFirst();
}

function attachToFirst(): void {
	const [first] = renderers;
	if (first !== undefined && !first.isDestroyed) {
		engine.attach(first);
	}
}
