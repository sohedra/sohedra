import type { Component } from "svelte";
import { expect } from "vitest";

import { type DrawnScreen, drawScreen } from "./kit-screen.svelte.js";

export type { KeyName } from "./kit-screen.svelte.js";

export interface DrawnSelect<Props, Exports> extends DrawnScreen<Props, Exports> {
	/** The lines of the open popup; `null` while it is closed. */
	readonly listed: () => string[] | null;
	/** What the trigger says, without its arrow. */
	readonly label: () => string;
	/** Whether the trigger's arrow says that the select is open. */
	readonly saysOpen: () => boolean;
	/** The names of the items marked as highlighted on the screen. */
	readonly highlighted: () => string[];
	/** The names of the items marked as chosen on the screen. */
	readonly chosen: () => string[];
}

/** Draws `component`, a select with a `trigger` and a `popup`, as `drawScreen` does. */
export async function drawSelect<
	Props extends { log?: string[] },
	Exports extends Record<string, unknown>,
>(
	component: Component<Props, Exports, string>,
	given: NoInfer<Props>,
	size: { width?: number; height?: number } = {},
): Promise<DrawnSelect<Props, Exports>> {
	const screen = await drawScreen(component, given, size);
	const { act, linesOf } = screen;
	const listed = () => linesOf("popup");
	const nameOf = (line: string) => line.replace("›", "").replace("✓", "").trim();
	const marked = (mark: string) =>
		(listed() ?? []).filter((line) => line.includes(mark)).map((line) => nameOf(line));
	// The items of a closed select mount a task after its trigger took focus.
	await act(() => new Promise((resolve) => setImmediate(resolve)));
	return {
		...screen,
		listed,
		label: () => (linesOf("trigger") ?? []).join(" ").replace(/[▲▼]/, "").trim(),
		saysOpen: () => (linesOf("trigger") ?? []).join("").includes("▲"),
		highlighted: () => marked("›"),
		chosen: () => marked("✓"),
	};
}

/** Puts focus on the trigger and waits until the hidden items a typed name finds are there. */
export async function focusClosed(
	select: Pick<DrawnSelect<object, object>, "focus" | "find" | "act">,
) {
	await select.focus("trigger");
	await expect
		.poll(async () => {
			await select.act();
			return select.find("popup");
		})
		.toBeDefined();
}
