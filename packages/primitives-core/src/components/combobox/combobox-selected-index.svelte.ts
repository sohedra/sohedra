import { untrack } from "svelte";

import { CommittedValue } from "../../foundation/kernel/index.js";
import { findSelectionIndex, type ItemEqualityComparer } from "../../foundation/list/index.js";
import type { ComboboxSelectionMode } from "./combobox-types.js";

/** What the selected index reads of its combobox. The names are the combobox store's own. */
export interface ComboboxSelectedIndexView {
	readonly open: boolean;
	readonly inline: boolean;
	/** Whether the Root has `items`. */
	readonly hasItems: boolean;
	/** The values of the list as rendered. */
	readonly values: readonly unknown[];
	/** The query frozen while the popup closes, `null` once released. */
	readonly closeQuery: string | null;
	readonly mode: ComboboxSelectionMode;
	/** The selected value. */
	readonly value: unknown;
	readonly isItemEqualToValue: ItemEqualityComparer;
}

interface SelectedIndexPhase {
	readonly index: number | null;
	readonly values: readonly unknown[];
	readonly closeQuery: string | null;
	readonly open: boolean;
	readonly value: unknown;
}

// One frozen empty list, the values before any item registers.
const EMPTY: readonly unknown[] = Object.freeze([]);
// No value yet: the first step indexes the selection.
const UNSET = Symbol("unset");

/**
 * Which item of a combobox is selected, which the list highlights when it opens. The index is
 * looked up again when the popup closes and, while closed, when the value or the frozen query
 * changes (and as the items of `items` change); while open it stays put, so toggling items of an
 * open multiple list doesn't move it. Rendered items re-assert it as they register.
 */
export class ComboboxSelectedIndex {
	// 1. Inputs
	readonly #combobox: ComboboxSelectedIndexView;

	// 2. Owned objects
	readonly #committed = new CommittedValue<SelectedIndexPhase>({
		initial: { index: null, values: EMPTY, closeQuery: null, open: false, value: UNSET },
	});

	// 3. State
	readonly #matched: number | null = $derived.by(() =>
		findSelectionIndex(
			this.#combobox.values,
			this.#combobox.value,
			this.#combobox.isItemEqualToValue,
			this.#combobox.mode === "multiple",
		),
	);
	// A pure step from the committed phase (see the class comment). It returns the committed phase
	// itself when nothing changed, so committing it is a fixed point.
	readonly #phase: SelectedIndexPhase = $derived.by(() => {
		const committed = this.#committed.current;
		const { values, closeQuery, open, value, hasItems, mode } = this.#combobox;
		let index = committed.index;
		if (mode !== "none") {
			const lookUp = open
				? hasItems && committed.closeQuery !== null && closeQuery === null
				: hasItems ||
					committed.open ||
					closeQuery !== committed.closeQuery ||
					!Object.is(value, committed.value);
			if (lookUp) {
				index = this.#matched;
			} else if (!hasItems && committed.values !== values) {
				// A registering item that holds the value re-asserts its index.
				index = mode === "multiple" ? this.#matched : (this.#matched ?? committed.index);
			}
		}
		return index === committed.index &&
			values === committed.values &&
			closeQuery === committed.closeQuery &&
			open === committed.open &&
			Object.is(value, committed.value)
			? committed
			: { index, values, closeQuery, open, value };
	});
	/** The selected item's index (the first selected one in multiple mode), or `null`. */
	readonly current: number | null = $derived(this.#phase.index);

	/** Pure: reads no context. */
	constructor(combobox: ComboboxSelectedIndexView) {
		this.#combobox = combobox;
	}

	// 4. Commands
	/** Sets the index directly: a clear, a chip removal, the close's cleanup. */
	set = (index: number | null): void => {
		untrack(() => this.#commit(index));
	};

	#commit(index: number | null): void {
		const combobox = this.#combobox;
		this.#committed.commit({
			index,
			values: combobox.values,
			closeQuery: combobox.closeQuery,
			open: combobox.open,
			value: combobox.value,
		});
	}

	// 5. Lifetime
	/**
	 * Seeds the index of an inline `items` list open from the start, which never has a closed pass
	 * that looks it up, then commits each phase. Called once by the combobox store's `connect()`.
	 */
	connect(): void {
		untrack(() => {
			const combobox = this.#combobox;
			if (combobox.inline && combobox.open && combobox.hasItems && combobox.mode !== "none") {
				this.#commit(this.#matched);
			}
		});
		this.#committed.follow(() => this.#phase);
	}
}
