import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { MarkedElements } from "./combobox-types.js";

/** Elements of one kind, to find the one around another: neither platform names an element's parent. */
function marked(): MarkedElements {
	const elements = new Set<OpenTUIElement>();
	return {
		attach(element) {
			elements.add(element);
			return () => void elements.delete(element);
		},
		has: (element) => elements.has(element),
		around: (inner) => [...elements].find((element) => element.contains(inner)) ?? null,
	};
}

/** The rows of the grids, which the arrows move between. */
export const gridRows: MarkedElements = marked();

/** The chips, which take focus and are no controls. */
export const chipBoxes: MarkedElements = marked();
