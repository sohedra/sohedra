import type { ComponentProps } from "svelte";

import AccordionApp from "../components/accordion/fixtures/accordion-app.svelte";
import { drawEntry } from "./kit-entry.js";
import type { ScreenOptions } from "./kit-screen.svelte.js";

/** The app's accordion, closed unless `props` say otherwise. */
export async function drawAccordion(
	props: ComponentProps<typeof AccordionApp> = {},
	options?: ScreenOptions,
) {
	const accordion = await drawEntry(AccordionApp, props, options);
	const { screen, linesOf } = accordion;
	return {
		...accordion,
		/** The items whose panel is on the screen. */
		open: () =>
			screen().flatMap((line) => {
				const name = /About (\w+)/.exec(line)?.[1];
				return name && linesOf(`panel ${name}`) ? [name] : [];
			}),
	};
}
