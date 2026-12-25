import { CommittedValue } from "../../foundation/kernel/index.js";
import {
	defaultItemEquality,
	findSelectionIndex,
	openSelectionAnchor,
} from "../../foundation/list/index.js";
import type {
	SelectSelectedIndexValue,
	SelectSelectedIndexDeps,
	SelectionPhase,
} from "./select-types.js";

// One frozen empty list, the values before any item registers.
const EMPTY: readonly unknown[] = Object.freeze([]);

/**
 * Which item of a select is selected. The index follows the value while the popup is closed or
 * opening; once open it moves only to an item that newly holds the value, so a selection or a value
 * the app sets doesn't move its highlight.
 */
export class SelectSelectedIndex {
	// 1. Inputs
	readonly #popup: SelectSelectedIndexDeps["popup"];
	readonly #value: SelectSelectedIndexValue;

	// 2. Owned objects
	readonly #committed = new CommittedValue<SelectionPhase>({
		initial: {
			index: null,
			values: EMPTY,
			anchor: undefined,
			comparer: defaultItemEquality,
			multiple: false,
		},
	});

	// 3. State
	// A pure step from the committed phase: the index locates the value until the popup has opened (the
	// app may set it in `onOpenChange`), then the anchor items newly holding the value move it to. It returns the committed phase itself
	// when nothing changed, so committing it is a fixed point.
	readonly #phase: SelectionPhase = $derived.by(() => {
		const committed = this.#committed.current;
		const { values, isItemEqualToValue: comparer, multiple } = this.#value;
		let anchor = this.#value.current;
		if (this.#popup.open && this.#popup.transitionStatus === undefined) {
			anchor =
				committed.values === values
					? committed.anchor
					: openSelectionAnchor({ previous: committed, values, value: anchor, comparer, multiple });
		}
		if (
			Object.is(anchor, committed.anchor) &&
			values === committed.values &&
			comparer === committed.comparer &&
			multiple === committed.multiple
		) {
			return committed;
		}
		const index = findSelectionIndex(values, anchor, comparer, multiple);
		return { index, values, anchor, comparer, multiple };
	});
	/** The selected item's index (the first selected one in multiple mode), or `null`. */
	readonly current: number | null = $derived(this.#phase.index);

	/** Pure: reads no context. */
	constructor(deps: SelectSelectedIndexDeps) {
		this.#popup = deps.popup;
		this.#value = deps.value;
	}

	// 5. Lifetime
	/** Commits each phase it settles on. Called once by the select store's `connect()`. */
	connect(): void {
		this.#committed.follow(() => this.#phase);
	}
}
