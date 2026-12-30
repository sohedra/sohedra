import type { ScrollBoxRenderable } from "@opentui/core";
import type { ComponentProps } from "svelte";

import ScrollAreaApp from "../components/scroll-area/fixtures/scroll-area-app.svelte";
import { drawEntry } from "./kit-entry.js";

/** The app's scroll area: twelve rows, four of which show, unless `props` say otherwise. */
export async function drawScrollArea(props: ComponentProps<typeof ScrollAreaApp> = {}) {
	const area = await drawEntry(ScrollAreaApp, props);
	const { find, linesOf } = area;
	return {
		...area,
		box: (id = "viewport") => find(id) as ScrollBoxRenderable,
		/** The rows of text that show. */
		rows: () => linesOf("viewport")!,
		/** What the Root says of its state. */
		state: (id = "state") => linesOf(id)!.join(" ").split(" "),
	};
}
