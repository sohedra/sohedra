import { untrack } from "svelte";

import type {
	AnyPlatformEvent,
	FocusFacts,
	PlatformTypes,
	Scheduler,
} from "../../foundation/kernel/index.js";
import {
	compareItemEquality,
	findItemIndex,
	findSelectionIndex,
	type HighlightModality,
} from "../../foundation/list/index.js";
import { comboboxSelectionKept } from "./combobox-rules.js";
import type {
	ComboboxHighlightView,
	ComboboxHighlightDeps,
	PendingQueryHighlight,
	HighlightChoice,
} from "./combobox-types.js";

/**
 * The highlighted item of a combobox's list: its index, `autoHighlight`, the highlight past the
 * end of a shrinking list, and the highlight a typed or cleared query moves once the filtered items
 * are known. The combobox's highlight report tells the app.
 */
export class ComboboxHighlight<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxHighlightView<T>;
	readonly #scheduler: Scheduler;
	readonly #focus: FocusFacts<T>;

	// 2. Owned objects
	#activeIndex: number | null = $state(null);
	// Bookkeeping nothing renders: the pending query highlight, and the deferred restore.
	#pending: PendingQueryHighlight | null = null;
	#cancelRestore: (() => void) | null = null;
	// The user's last highlight while it follows its item, whether the pointer made it (kept through
	// a refresh), and whether an arrow key opened the popup (its first highlight is the user's).
	#choice: HighlightChoice | null = null;
	#pointer = false;
	#openedByKey = false;

	/** Pure: reads no context. */
	constructor(deps: ComboboxHighlightDeps<T>) {
		this.#combobox = deps.combobox;
		this.#scheduler = deps.scheduler;
		this.#focus = deps.focus;
	}

	/** The highlighted item's index. */
	get current(): number | null {
		return this.#activeIndex;
	}

	/** Whether a kept-mounted dialog's close hid the inline list, ending its opening's highlight. */
	get hidden(): boolean {
		const combobox = this.#combobox;
		return !combobox.open && combobox.inline && combobox.platformView.inlineInDialog();
	}

	/** Whether the pointer made the highlight: an autocomplete doesn't complete the input to it. */
	get byPointer(): boolean {
		return this.#pointer;
	}

	// 4. Commands
	/** Highlights `index` without a reason of its own: the report says `none`. */
	set = (index: number | null): void => {
		this.#setAutomatic(index);
	};

	/**
	 * Highlights `index` (or none), moved by `input`; `chosenBy` is the input the user made it with
	 * when the report carries none (the first highlight of a popup an arrow key opened).
	 */
	highlight = (
		index: number | null,
		input: HighlightModality,
		event: AnyPlatformEvent<T> | undefined,
		chosenBy: HighlightModality = input,
	): void => {
		untrack(() => {
			const combobox = this.#combobox;
			if (index !== this.#activeIndex) {
				combobox.moved(input, event);
			}
			const query = combobox.listQuery;
			this.#pointer = chosenBy === "pointer";
			this.#choice =
				chosenBy !== undefined && index !== null && query !== null
					? { value: combobox.candidates[index], index, query, selection: combobox.value }
					: null;
			this.#activeIndex = index;
		});
	};

	/** The popup opened, by an arrow key or not, or closed. */
	openedByKey = (byKey: boolean): void => {
		this.#openedByKey = byKey;
	};

	// An automatic move: the user's highlight no longer follows its item.
	#setAutomatic(index: number | null): void {
		if (index !== untrack(() => this.#activeIndex)) {
			this.#choice = null;
			this.#pointer = false;
		}
		this.#activeIndex = index;
	}

	/**
	 * List navigation moved the highlight. Automatic moves are ignored while closed (an inline list
	 * still clears its highlight), every move while the popup animates out, and an automatic move
	 * to the same selection's new index once the user highlighted an item.
	 */
	navigate = (
		index: number | null,
		input: HighlightModality,
		event: AnyPlatformEvent<T> | undefined,
	): void => {
		untrack(() => {
			const combobox = this.#combobox;
			if (
				(!event && !combobox.open && !(combobox.inline && index === null)) ||
				(!combobox.open && combobox.transitionStatus === "ending")
			) {
				return;
			}
			const openedByKey = this.#openedByKey;
			this.#openedByKey = false;
			const choice = this.#choice;
			if (
				!event &&
				index !== null &&
				choice !== null &&
				comboboxSelectionKept(
					choice.selection,
					combobox.value,
					combobox.mode === "multiple",
					combobox.isItemEqualToValue,
				)
			) {
				return;
			}
			this.highlight(index, input, event, openedByKey && !event ? "keyboard" : input);
		});
	};

	/** The user typed: once the filtered items are known, a query highlights its first item. */
	queryTyped = (hasQuery: boolean): void => {
		this.#pending = { hasQuery };
	};

	/** A selection cleared the query: the highlight returns to the selected item. */
	queryClearedBySelection = (): void => {
		this.#pending = { hasQuery: false, selection: true };
	};

	/** The value the selection clearing the query just added, which then stays highlighted. */
	keepToggled = (value: unknown): void => {
		if (this.#pending) {
			this.#pending.toggledValue = value;
		}
	};

	/** Drops a pending typed-query highlight. */
	discardPendingQuery = (): void => {
		if (this.#pending?.hasQuery) {
			this.#pending = null;
		}
	};

	/**
	 * The list, the highlight, the query or the open state changed: resolves a pending query
	 * highlight, auto-highlights, and clears a highlight past the end of the list.
	 */
	reconcile = (): void => {
		untrack(() => this.#reconcile());
	};

	#reconcile(): void {
		const combobox = this.#combobox;
		if (this.#choice?.query !== combobox.listQuery || this.#pending) {
			this.#choice = null;
		}
		if (this.hidden) {
			this.#choice = null;
			this.#pending = null;
			return;
		}
		const candidates = combobox.candidates;
		const pending = this.#pending;
		if (pending) {
			this.#resolvePending(pending, candidates);
		}
		if (!combobox.open && !combobox.inline) {
			return;
		}
		const active = this.#activeIndex;
		if (active == null) {
			if (combobox.autoHighlight === "always" && candidates.length > 0) {
				this.#setAutomatic(0);
			}
			return;
		}
		if (this.#follow(active, candidates)) {
			return;
		}
		if (active >= candidates.length) {
			this.#setAutomatic(null);
		}
	}

	// Refreshed results moved the user's highlighted item: the highlight follows it, even from an
	// index past the new end. Returns whether it moved.
	#follow(active: number, candidates: readonly unknown[]): boolean {
		const choice = this.#choice;
		const comparer = this.#combobox.isItemEqualToValue;
		if (
			choice === null ||
			choice.value === undefined ||
			choice.index !== active ||
			compareItemEquality(candidates[active], choice.value, comparer)
		) {
			return false;
		}
		const index = findItemIndex(this.#combobox.items.filteredValues, choice.value, comparer);
		if (index === -1) {
			return false;
		}
		this.#choice = { ...choice, index };
		this.#activeIndex = index;
		return true;
	}

	#resolvePending(pending: PendingQueryHighlight, candidates: readonly unknown[]): void {
		const combobox = this.#combobox;
		const view = combobox.platformView;
		const navigable = combobox.open || combobox.inline || view.positionerVisible();
		const mode = combobox.autoHighlight;
		const empty = combobox.inputText.trim() === "";
		if (pending.hasQuery) {
			const inputFocused = this.#focus.within(combobox.elements.input);
			if (!mode || empty || (combobox.inline && mode !== "always" && !inputFocused)) {
				this.#pending = null;
			} else if (
				navigable &&
				// Rendered items may register with holes, but an opening waits for the first ones.
				(combobox.derivesList ? candidates[0] !== undefined : candidates.length > 0)
			) {
				this.#setAutomatic(0);
				this.#pending = null;
			}
		} else if (empty) {
			// Handled once the clear committed: a controlled input may reject it.
			this.#pending = null;
			if (navigable) {
				if (mode === "always" && !pending.selection && combobox.mode === "none") {
					this.#setAutomatic(0);
				}
				this.#scheduleRestore(pending);
			}
		}
	}

	// Items mounted by the clear register in a later update, so the restore waits for a microtask.
	#scheduleRestore(pending: PendingQueryHighlight): void {
		this.#cancelRestore?.();
		this.#cancelRestore = this.#scheduler.microtask(() => {
			this.#cancelRestore = null;
			untrack(() => this.#restore(pending));
		});
	}

	// Returns the highlight to the selected item, the anchor the popup opens on.
	#restore(pending: PendingQueryHighlight): void {
		const combobox = this.#combobox;
		const view = combobox.platformView;
		if (
			(!combobox.open && (!combobox.inline || view.inlineInDialog())) ||
			(view.inputText() ?? "").trim() !== ""
		) {
			return;
		}
		const selected = combobox.value;
		const multiple = combobox.mode === "multiple";
		const hasSelection =
			multiple && Array.isArray(selected)
				? selected.length > 0
				: combobox.mode !== "none" && selected != null;
		if (hasSelection) {
			const candidates = combobox.candidates;
			const comparer = combobox.isItemEqualToValue;
			const toggled = findItemIndex(candidates, pending.toggledValue, comparer);
			this.#setAutomatic(
				toggled !== -1 ? toggled : findSelectionIndex(candidates, selected, comparer, multiple),
			);
		} else if (pending.selection) {
			this.#setAutomatic(null);
		} else if (combobox.autoHighlight === "always") {
			this.#setAutomatic(0);
		}
	}

	// 5. Lifetime
	/** A deferred restore never outlives the combobox. Called once by its store's `connect()`. */
	connect(): void {
		// Cancels a pending restore when the combobox goes.
		$effect(() => () => {
			this.#cancelRestore?.();
			this.#cancelRestore = null;
		});
	}
}
