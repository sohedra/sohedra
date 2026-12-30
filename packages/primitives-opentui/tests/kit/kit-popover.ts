import type { ComponentProps } from "svelte";

import PopoverApp from "../components/popover/fixtures/popover-app.svelte";
import { drawEntry } from "./kit-entry.js";
import type { KeyName, ScreenOptions } from "./kit-screen.svelte.js";

export type AppProps = ComponentProps<typeof PopoverApp>;

/** The id of the trigger the app has unless a test gives it others. */
export const TRIGGER = "trigger Account";

/** The app's popover, closed unless `props` say otherwise. */
export async function drawPopover(props: AppProps = {}, options?: ScreenOptions) {
	const popover = await drawEntry(PopoverApp, props, options);
	const { act, linesOf, click, focus, press, told } = popover;
	return {
		...popover,
		/** The lines of the popup; `null` while it is closed. */
		shown: () => linesOf("popup"),
		/** The lines of the popover in the popup. */
		shownInside: () => linesOf("inner"),
		/** Whether the trigger's arrow says that the popover is open. */
		saysOpen: (trigger = TRIGGER) => (linesOf(trigger) ?? []).join("").includes("▲"),
		/** Opens the popover by a click, the mouse still on the trigger, and forgets what was told. */
		openByMouse: async (trigger = TRIGGER) => {
			await click(trigger);
			told();
		},
		/** Opens the popover with `key` on its trigger, and forgets what was told. */
		openByKey: async (key: KeyName = "Enter") => {
			await focus(TRIGGER);
			await press(key);
			told();
		},
		/** Waits `ms`, and draws. */
		wait: (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
	};
}
