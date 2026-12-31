import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";

import type { ElementAttachment } from "./kernel-types.js";

/**
 * An attachment that reports its element to `set`, and `null` when it detaches, unless the ref
 * moved on: another element of the part attached since (a `render` swap), or `get` (the bound ref)
 * holds another element.
 */
export function attachRef(
	set: (element: OpenTUIElement | null) => void,
	get: () => OpenTUIElement | null | undefined,
): ElementAttachment {
	let current: OpenTUIElement | null = null;
	return (element) => {
		current = element;
		untrack(() => set(element));
		return () => {
			if (current !== element) return;
			current = null;
			// Read a microtask later, as `bind:this` does: a `$bindable` read in a teardown returns
			// what this component last wrote, not the binding's current value.
			queueMicrotask(() => {
				if (current !== null) return;
				const bound = get();
				if (bound === element || bound == null) {
					set(null);
				}
			});
		};
	};
}
