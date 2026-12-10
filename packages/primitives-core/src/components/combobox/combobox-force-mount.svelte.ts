import { untrack } from "svelte";

import { matchItemText } from "../../foundation/list/index.js";
import type { ComboboxSelectionMode } from "./combobox-types.js";

/** What the force mount reads of its combobox. The names are the combobox store's own. */
export interface ComboboxForceMountView {
	readonly mode: ComboboxSelectionMode;
	readonly items: { readonly hasItems: boolean };
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	readonly itemToStringValue: ((value: unknown) => string) | undefined;
	readonly itemToStringLabel: ((value: unknown) => string) | undefined;
}

/**
 * Whether a combobox's items are mounted (hidden) while the popup is closed, so closed typeahead
 * and autofill find their rendered labels. Once mounted they stay.
 */
export class ComboboxForceMount {
	readonly #combobox: ComboboxForceMountView;
	#mounted = $state(false);

	/** Pure: reads no context. */
	constructor(combobox: ComboboxForceMountView) {
		this.#combobox = combobox;
	}

	/** Whether the items are force-mounted. */
	get current(): boolean {
		return this.#mounted;
	}

	/** Mounts the items before the popup opens, unless `items` gives their labels already. */
	forceMount = (): void => {
		if (!untrack(() => this.#combobox.items.hasItems)) {
			this.#mounted = true;
		}
	};

	/**
	 * Autofill set `text` on the hidden input: a single combobox mounts its items so their rendered
	 * labels register, unless its `items` already name the text.
	 */
	forceMountItems = (text: string): void => {
		untrack(() => {
			const combobox = this.#combobox;
			if (combobox.mode === "single" && !(combobox.items.hasItems && this.#itemsName(text))) {
				this.#mounted = true;
			}
		});
	};

	// Whether an item's serialized value or label is `text`, ignoring case.
	#itemsName(text: string): boolean {
		const combobox = this.#combobox;
		const strings = {
			itemToStringValue: combobox.itemToStringValue,
			itemToStringLabel: combobox.itemToStringLabel,
			labelAt: () => undefined,
		};
		return matchItemText(text, combobox.values, strings) !== -1;
	}
}
