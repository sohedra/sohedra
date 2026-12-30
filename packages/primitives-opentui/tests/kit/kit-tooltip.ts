import type { ComponentProps } from "svelte";

import TooltipApp from "../components/tooltip/fixtures/tooltip-app.svelte";
import { drawEntry } from "./kit-entry.js";
import type { ScreenOptions } from "./kit-screen.svelte.js";

export type AppProps = ComponentProps<typeof TooltipApp>;

/** The app's buttons with their tooltips, closed unless `props` say otherwise. */
export async function drawTooltip(props: AppProps = {}, options?: ScreenOptions) {
	const tooltip = await drawEntry(TooltipApp, props, options);
	const { act, linesOf, focus, hover, press } = tooltip;
	return {
		...tooltip,
		/** Whether the tooltip of the button `name` is on the screen. */
		isShown: (name = "Bold") => linesOf(`tip ${name}`) !== null,
		/** Focus on the first button by the keys. */
		tabTo: async () => {
			await focus("before");
			await press("Tab");
		},
		/** The mouse goes where nothing is. */
		leave: () => hover("page", 45),
		/** Waits `ms`, and draws. */
		wait: (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
	};
}
