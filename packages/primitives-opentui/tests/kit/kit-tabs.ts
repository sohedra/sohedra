// The Tabs demo drawn in a test, with what a test reads of it: the frame and the focused tab's text.
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync } from "svelte";

import type { TabsRootChangeEventDetails, TabsTabValue } from "../../src/index.js";
import Demo from "../components/tabs/fixtures/tabs-demo.svelte";
import { drawn } from "./kit-app.js";

export interface DrawnTabs {
	setup: TestRendererSetup;
	changes: { value: TabsTabValue; details: TabsRootChangeEventDetails }[];
	/** The frame's lines, without trailing spaces or empty lines at the end. */
	frame(): Promise<string>;
	/** The text the focused renderable draws, or null when nothing is focused. */
	focused(): string | null;
}

/** The demo, horizontal: `One Two Three` on the first row (Two disabled), the panel below. */
export async function drawTabs(
	props: {
		orientation?: "horizontal" | "vertical";
		activateOnFocus?: boolean;
		keepMounted?: boolean;
		marks?: boolean;
		bordered?: boolean;
		firstId?: string;
		ids?: boolean;
	} = {},
): Promise<DrawnTabs> {
	const changes: DrawnTabs["changes"] = [];
	const setup = await drawn(Demo, { ...props, changes });
	// A click finds its renderable in the last frame drawn.
	await setup.renderOnce();
	return {
		setup,
		changes,
		async frame() {
			flushSync();
			await setup.renderOnce();
			return setup
				.captureCharFrame()
				.split("\n")
				.map((line) => line.trimEnd())
				.join("\n")
				.trimEnd();
		},
		focused() {
			flushSync();
			const renderable = setup.renderer.currentFocusedRenderable;
			// Boundary: a tab is a box holding one text, whose chunks spell it.
			const text = renderable?.getChildren()[0] as { plainText?: string } | undefined;
			return text?.plainText ?? null;
		},
	};
}
