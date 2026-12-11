import { untrack } from "svelte";

import { Typeahead, type TypeaheadList } from "../../foundation/collection/index.js";
import {
	createChangeEventDetails,
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import { stringifyAsLabel } from "../../foundation/list/index.js";
import type { ComboboxTypeaheadComboboxView, ComboboxTypeaheadDeps } from "./combobox-types.js";

/**
 * Typing on a closed single combobox's trigger selects the item it matches: the labels of
 * `items`, else of the mounted items, skipping those disabled by attribute.
 */
export class ComboboxTypeahead<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxTypeaheadComboboxView<T>;

	// 2. Owned objects
	readonly #typeahead: Typeahead;
	readonly #list: TypeaheadList;

	/** Pure: reads no context. */
	constructor(deps: ComboboxTypeaheadDeps<T>) {
		const combobox = deps.combobox;
		this.#combobox = combobox;
		this.#typeahead = new Typeahead(
			() => ({ disabledIndices: (index) => combobox.collection.facts(index)?.disabled === true }),
			{ scheduler: deps.scheduler },
		);
		this.#list = {
			get size() {
				return combobox.values.length;
			},
			facts(index) {
				if (combobox.hasItems) {
					return {
						hidden: false,
						disabled: false,
						nativelyDisabled: false,
						label: stringifyAsLabel(combobox.values[index], combobox.itemToStringLabel),
					};
				}
				const info = combobox.collection.facts(index);
				return info && { ...info, hidden: false, nativelyDisabled: false };
			},
			get activeIndex() {
				return combobox.activeIndex;
			},
			get selectedIndex() {
				return combobox.selectedIndex;
			},
			open: false,
		};
	}

	// 4. Commands
	/** A key went down on the trigger. Returns whether to stop the key. */
	keyDown = (input: KeyFacts, event: PlatformEvent<T, typeof REASONS.none>): boolean => {
		const combobox = this.#combobox;
		if (!untrack(() => combobox.typeaheadEnabled)) {
			return false;
		}
		const result = untrack(() => this.#typeahead.keyDown(input, this.#list));
		const value = result.match === null ? undefined : untrack(() => combobox.values[result.match!]);
		if (value !== undefined) {
			combobox.setSelectedValue(value, createChangeEventDetails(REASONS.none, event));
		}
		return result.stop;
	};

	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	focusOut = (staysInside: boolean): void => {
		if (untrack(() => this.#combobox.typeaheadEnabled)) {
			this.#typeahead.focusOut(staysInside);
		}
	};

	// 5. Lifetime
	/** Ends typing sessions as the popup opens or closes, or the selection changes. */
	connect(): void {
		const combobox = this.#combobox;
		// A typing session ends when the popup opens or closes, or the selection changes.
		watch([() => combobox.open, () => combobox.selectedIndex], ([open, selectedIndex]) =>
			this.#typeahead.openChanged(open, selectedIndex),
		);
		// A pending typeahead reset never outlives the combobox.
		$effect(() => () => this.#typeahead.stop());
	}
}
