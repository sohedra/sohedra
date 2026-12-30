import type { ComponentProps } from "svelte";

import CollapsibleApp from "../components/collapsible/fixtures/collapsible-app.svelte";
import { drawEntry } from "./kit-entry.js";

/** The app's collapsible, closed unless `props` say otherwise. */
export async function drawCollapsible(props: ComponentProps<typeof CollapsibleApp> = {}) {
	const collapsible = await drawEntry(CollapsibleApp, props);
	return {
		...collapsible,
		/** Whether the panel is on the screen. */
		isOpen: () => collapsible.linesOf("panel") !== null,
	};
}
