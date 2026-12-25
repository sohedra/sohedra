import { untrack } from "svelte";

import { CollectionItem } from "../../foundation/collection/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import { findItemIndex, type HighlightModality } from "../../foundation/list/index.js";
import { getIndexAfterChipRemoval } from "./combobox-rules.js";
import type {
	ComboboxChipState,
	ComboboxRootChangeEventDetails,
	ComboboxChipComboboxView,
	ComboboxChipStoreDeps,
} from "./combobox-types.js";

/** One chip of a multiple combobox: its place among the chips, its state, and its removal. */
export class ComboboxChipStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxChipComboboxView<T>;

	// 2. Owned objects
	/** The chip's place among the chips. */
	readonly entry: CollectionItem<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the chip ignores user interaction: its combobox's. */
	readonly disabled: boolean = $derived.by(() => this.#combobox.disabled);
	/** Whether the chip takes the user's changes. */
	readonly interactive: boolean = $derived.by(() => !this.disabled && !this.#combobox.readOnly);

	/** Whether the chip's remove button is disabled: by the chip, or by its own `disabled`. */
	removeDisabled(own: boolean): boolean {
		return this.disabled || own;
	}

	/** Whether the chip's remove button takes the user's press. */
	removeInteractive(own: boolean): boolean {
		return !this.removeDisabled(own) && !this.#combobox.readOnly;
	}
	/** The Chip part's state. */
	readonly state: ComboboxChipState = $derived.by(() => ({
		disabled: this.disabled,
		readOnly: this.#combobox.readOnly,
	}));

	/** Pure: takes the chip's place in render order. */
	constructor(deps: ComboboxChipStoreDeps<T>) {
		this.#combobox = deps.combobox;
		this.entry = new CollectionItem(() => ({ metadata: null }), {
			collection: deps.chips.collection,
		});
	}

	/** The chip's index among the chips. */
	get index(): number {
		return this.entry.index;
	}

	#remaining(): unknown[] {
		const value = this.#combobox.value;
		const index = this.index;
		return Array.isArray(value) ? value.filter((_, at) => at !== index) : [];
	}

	// 4. Intents
	/**
	 * The chip's remove button was pressed (`input`: `keyboard` for a key): its value is removed,
	 * and the highlight leaves it if it was on its item. Returns the change's details.
	 */
	remove = (
		event: PlatformEvent<T, typeof REASONS.chipRemovePress>,
		input?: HighlightModality,
	): ComboboxRootChangeEventDetails<T> =>
		untrack(() => {
			const combobox = this.#combobox;
			const details = createChangeEventDetails(REASONS.chipRemovePress, event);
			const value = combobox.value;
			const removed = Array.isArray(value) ? value[this.index] : undefined;
			// A removed value filtered out of the list can't be the highlighted one.
			const removedIndex = findItemIndex(combobox.values, removed, combobox.isItemEqualToValue);
			if (removedIndex !== -1 && removedIndex === combobox.activeIndex) {
				combobox.setIndices({ activeIndex: null, input, event });
			}
			combobox.setSelectedValue(this.#remaining(), details);
			return details;
		});

	/**
	 * Backspace or Delete on the chip: removes its value. Returns the index of the chip focus
	 * moves to, or `undefined` for the input.
	 */
	removeByKey = (event: PlatformEvent<T, typeof REASONS.none>): number | undefined =>
		untrack(() => {
			const combobox = this.#combobox;
			if (!this.interactive) {
				return this.index;
			}
			const count = Array.isArray(combobox.value) ? combobox.value.length : 0;
			const next = getIndexAfterChipRemoval(this.index, count);
			combobox.setIndices({ activeIndex: null, selectedIndex: null, input: "keyboard", event });
			combobox.setSelectedValue(this.#remaining(), createChangeEventDetails(REASONS.none, event));
			return next;
		});
}
