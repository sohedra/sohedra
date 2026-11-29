import type { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { MouseEventHandler } from "svelte/elements";

import { useButton } from "../../foundation/button/index.js";
import {
	createChangeEventDetails,
	type Props,
	type WebTypes,
} from "../../foundation/kernel/index.js";

/** What `useCollapsibleToggle` reads of its trigger. */
export interface CollapsibleToggleOptions {
	/** Whether the trigger ignores presses. */
	readonly disabled: boolean;
	/** Whether the element is a native `<button>`. */
	readonly native: boolean;
}

/**
 * A collapsible's trigger (Collapsible.Trigger, Accordion.Trigger): a button whose press opens or
 * closes the panel, naming the panel it controls while it is open. `props` go on the trigger's
 * element, `after` is `Part`'s.
 */
export function useCollapsibleToggle(
	collapsible: CollapsibleStore<WebTypes>,
	options: () => CollapsibleToggleOptions,
): { readonly props: Props; readonly after: (merged: Props) => Props } {
	const button = useButton(() => ({ disabled: options().disabled, native: options().native }));
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		collapsible.toggle(createChangeEventDetails(REASONS.triggerPress, event));
	};
	return {
		get props() {
			return {
				"aria-controls": collapsible.open ? collapsible.panelId : undefined,
				"aria-expanded": collapsible.open,
				onclick,
			};
		},
		after: button.after,
	};
}
