import type { ComponentProps } from "svelte";

import ContextMenuApp from "../components/context-menu/fixtures/context-menu-app.svelte";
import { drawEntry, type MouseAt } from "./kit-entry.js";
import type { ScreenOptions } from "./kit-screen.svelte.js";

export type AppProps = ComponentProps<typeof ContextMenuApp>;

/** The right mouse button. */
export const RIGHT = 2;

/** The app's list of files with its context menu, closed unless `props` say otherwise. */
export async function drawContextMenu(props: AppProps = {}, options?: ScreenOptions) {
	const menu = await drawEntry(ContextMenuApp, props, options);
	const { act, linesOf, boxOf, hold, letGo } = menu;
	return {
		...menu,
		/** The lines of the popup; `null` while it is closed. */
		shown: () => linesOf("popup"),
		/** Where the popup is: x and y. */
		at: (id = "popup") => boxOf(id).slice(0, 2),
		/** A click with the right button, `place` cells into `id`'s box. */
		rightClick: async (id: string, place: MouseAt = {}) => {
			await hold(id, { ...place, button: RIGHT });
			await letGo(id, { ...place, button: RIGHT });
		},
		/** Waits `ms`, and draws. */
		wait: (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
	};
}
