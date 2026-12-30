import type { ComponentProps } from "svelte";

import SelectSearch from "../components/select/fixtures/select-search.svelte";
import { drawSelect } from "./kit-select.svelte.js";

export type SearchProps = ComponentProps<typeof SelectSearch>;

/** The country picker, closed unless `props` say otherwise. */
export async function drawSearch(
	props: SearchProps = {},
	size?: { width: number; height: number },
) {
	const select = await drawSelect(SelectSearch, props, size);
	const { focus, press, linesOf, log } = select;
	return {
		...select,
		/** The names in the list, without their marks. */
		found: () => (linesOf("list") ?? []).map((line) => line.replace(/[›✓]/g, "").trim()),
		/** Opens the select from its trigger with `key`. */
		openWith: async (key: "Enter" | "Down" | "Up") => {
			await focus("trigger");
			await press(key);
		},
		/** What the app was told of the text: the text and why. */
		queries: () => log.filter((entry) => /"[^"]*":(input|clear|popup)-/.test(entry)),
		/** What the app was told of the value. */
		choices: () =>
			log.filter((entry) => entry.endsWith(":item-press") && !/^(true|false)/.test(entry)),
	};
}
