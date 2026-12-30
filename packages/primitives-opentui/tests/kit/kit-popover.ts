// The Popover demos drawn in a test, with what a test reads of them: the frame and the changes.
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync } from "svelte";

import Demo from "../components/popover/fixtures/popover-demo.svelte";
import Detached from "../components/popover/fixtures/popover-detached.svelte";
import Parts from "../components/popover/fixtures/popover-parts.svelte";
import { drawn } from "./kit-app.js";

export interface DrawnPopover {
	setup: TestRendererSetup;
	changes: string[];
	/** The frame's lines, without trailing spaces or empty lines at the end, after a frame settles. */
	frame(): Promise<string>;
	/** Clicks the cell at `x`, `y` with the left button, on the last frame drawn. */
	click(x: number, y: number): Promise<void>;
}

/**
 * The demo on a 30 by 8 screen, closed, its trigger where `triggerLeft` and `triggerTop` put it.
 * Keys come as the kitty protocol sends them, where Escape is a whole key at once, not the start
 * of a sequence.
 */
export async function drawPopover(
	props: {
		side?: "top" | "bottom" | "left" | "right";
		keepMounted?: boolean;
		nested?: boolean;
		letsEscapeOn?: boolean;
		other?: boolean;
		removes?: boolean;
		inset?: number;
		triggerLeft?: number;
		triggerTop?: number;
		open?: boolean;
	} = {},
): Promise<DrawnPopover> {
	const changes: string[] = [];
	const setup = await drawn(Demo, { ...props, changes }, 30, 8, { kittyKeyboard: true });
	return drawnPopover(setup, changes);
}

/** The demo with every part on a 30 by 10 screen, closed: trigger A at 4, 1 and B at 20, 1. */
export async function drawParts(props: { backdrop?: boolean } = {}): Promise<DrawnPopover> {
	const changes: string[] = [];
	const setup = await drawn(Parts, { ...props, changes }, 30, 10, { kittyKeyboard: true });
	return drawnPopover(setup, changes);
}

/** Two triggers on the first two rows of a 30 by 8 screen, and the popover both open by a handle. */
export async function drawDetached(props: { keeps?: boolean } = {}): Promise<DrawnPopover> {
	const changes: string[] = [];
	const setup = await drawn(Detached, { ...props, changes }, 30, 8, { kittyKeyboard: true });
	return drawnPopover(setup, changes);
}

/** `setup` drawn to its first settled frame, with the reads a test makes of it. */
async function drawnPopover(setup: TestRendererSetup, changes: string[]): Promise<DrawnPopover> {
	const frame = async () => {
		// One frame lays the popup out, and the next draws it where it was placed.
		for (let i = 0; i < 3; i++) {
			flushSync();
			await setup.renderOnce();
		}
		return setup
			.captureCharFrame()
			.split("\n")
			.map((line) => line.trimEnd())
			.join("\n")
			.trimEnd();
	};
	await frame();
	return {
		setup,
		changes,
		frame,
		async click(x, y) {
			await setup.mockMouse.click(x, y);
			await frame();
		},
	};
}
