import { parseColor } from "@opentui/core";
import type { Component } from "svelte";

import { drawScreen } from "./kit-screen.svelte.js";

const GREEN = parseColor("green");

/** Draws an app with a bar twenty cells wide, whose track is gray and whose indicator is green. */
export async function drawBar<Props extends { log?: string[] }>(
	component: Component<Props, Record<string, never>, string>,
	props: NoInfer<Props>,
) {
	const drawn = await drawScreen(component, props);
	const { setup, boxOf, linesOf } = drawn;
	return {
		...drawn,
		/** The track as it is drawn: `=` for the indicator, `.` for the rest. */
		bar: () => {
			const [x, y, width] = boxOf("track");
			const line = setup
				.captureSpans()
				.lines[y]!.spans.map((span) => (span.bg.equals(GREEN) ? "=" : ".").repeat(span.width));
			return line.join("").slice(x, x + width);
		},
		/** What the Value part says. */
		says: () => (linesOf("value") ?? []).join(""),
	};
}
