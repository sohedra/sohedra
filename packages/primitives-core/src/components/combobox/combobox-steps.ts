import { untrack } from "svelte";

import {
	type AnyPlatformEvent,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import type { OpenChangeSource } from "../../foundation/popup-base/index.js";
import type { ComboboxStore } from "./combobox-store.svelte.js";
import type {
	ComboboxRootChangeEventDetails,
	ComboboxRootOpenChangeEventDetails,
} from "./combobox-types.js";

type Details<T extends PlatformTypes> = ComboboxRootChangeEventDetails<T>;
type OpenDetails<T extends PlatformTypes> = ComboboxRootOpenChangeEventDetails<T>;

/** How an input value change came about: `typed` by the user, or an `edit` of the input's own. */
export interface ComboboxInputSource {
	readonly typed?: boolean | undefined;
	readonly edit?: boolean | undefined;
}

/** A combobox, as its steps read and drive it: its blocks and the state they decide with. */
export type ComboboxStepsComboboxPort<T extends PlatformTypes> = Pick<
	ComboboxStore<T>,
	| "activeIndex"
	| "autoHighlight"
	| "candidates"
	| "elements"
	| "expanded"
	| "fieldValue"
	| "highlight"
	| "inline"
	| "inputInsidePopup"
	| "inputMatchesSelectedValue"
	| "inputQuery"
	| "items"
	| "listQuery"
	| "link"
	| "mode"
	| "openOnInputClick"
	| "platformView"
	| "popup"
	| "query"
	| "selectedLabel"
	| "selection"
	| "setIndices"
>;

/** What the steps are given once, by their combobox. */
export interface ComboboxStepsDeps<T extends PlatformTypes> {
	/** The combobox they belong to. */
	readonly combobox: ComboboxStepsComboboxPort<T>;
	/** The platform's event for a change no event caused. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/**
 * The steps of a combobox's own changes and the reactions between its parts: opening and closing
 * with the query frozen during the exit, the input value, the selection and the input it fills,
 * item presses, and the cleanup once the popup unmounts. Its store calls them; each runs untracked.
 */
export class ComboboxSteps<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxStepsComboboxPort<T>;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none>;

	// 2. Owned objects
	// Bookkeeping nothing renders: whether the last input change was a clear (it then needs no
	// cleanup clear after closing), the query an item press or an edit started from while the close
	// it causes runs, and what a close read before its pipeline ran.
	#hadInputClear = false;
	#eventQuery: string | null = null;
	#closing: { readonly query: string; readonly changedAfterOpen: boolean } | null = null;

	/** Pure: reads no context. */
	constructor(deps: ComboboxStepsDeps<T>) {
		this.#combobox = deps.combobox;
		this.#changeEvent = deps.changeEvent;
	}

	#details(
		reason: string,
		event?: AnyPlatformEvent<T>,
		extra: { readonly isItemPress?: boolean } = {},
	): Details<T> {
		// A generic `T` hides that each event is the platform's event for its reason.
		const details = createChangeEventDetails(
			reason as typeof REASONS.none,
			(event ?? this.#changeEvent()) as PlatformEvent<T, typeof REASONS.none>,
		) as Details<T>;
		if (extra.isItemPress !== undefined) {
			details.isItemPress = extra.isItemPress;
		}
		return details;
	}

	// 3. Pipeline hooks
	/** An opening passes the pipeline. Returns `true`: it goes on. */
	opening = (): boolean => true;

	/**
	 * A close is about to run: it remembers the query to freeze. Without Combobox.Empty an empty
	 * list is hidden with CSS, so Escape then reaches a parent popup.
	 */
	closing = (details: Details<T>): boolean => {
		const combobox = this.#combobox;
		if (
			details.reason === REASONS.escapeKey &&
			combobox.items.hasItems &&
			combobox.items.filteredValues.length === 0 &&
			!combobox.elements.empty
		) {
			details.allowPropagation();
		}
		this.#closing = {
			query: this.#eventQuery ?? combobox.query,
			changedAfterOpen: combobox.inputQuery.changedAfterOpen,
		};
		return true;
	};

	/** An opening went through: a reopen during the close keeps what it was given. */
	opened = (details: Details<T>): void => {
		const combobox = this.#combobox;
		if (details.reason !== REASONS.inputChange) {
			combobox.highlight.discardPendingQuery();
		}
		combobox.highlight.openedByKey(details.reason === REASONS.listNavigation);
		combobox.elements.forgetTriggerReference();
		if (combobox.inputQuery.closeQuery !== null) {
			this.#interruptedReopen(details.reason === REASONS.inputChange);
		}
	};

	/** A close went through: a query changed while open keeps filtering while the popup exits. */
	closed = (details: Details<T>): void => {
		const combobox = this.#combobox;
		const closing = this.#closing;
		this.#closing = null;
		combobox.highlight.discardPendingQuery();
		combobox.highlight.openedByKey(false);
		combobox.elements.forgetTriggerReference();
		if (closing?.changedAfterOpen) {
			this.#freezeQuery(closing.query, details);
		}
		if (
			combobox.inputInsidePopup &&
			(details.reason === REASONS.focusOut || details.reason === REASONS.outsidePress)
		) {
			this.blurred();
		}
	};

	/** `open` turned true or false, by a request or from outside. */
	openChanged = (open: boolean): void => {
		const combobox = this.#combobox;
		combobox.elements.forgetTriggerReference();
		if (!open) {
			combobox.highlight.discardPendingQuery();
		}
	};

	/** The popup unmounted after closing: the query and the highlight start over. */
	unmounted = (): void => {
		const combobox = this.#combobox;
		const query = combobox.inputQuery;
		query.setChangedAfterOpen(false);
		query.setCloseQuery(null);
		combobox.setIndices(
			combobox.mode === "none" ? { activeIndex: null, selectedIndex: null } : { activeIndex: null },
		);
		const shown = combobox.platformView.inputText();
		// A filter typed in multiple mode without selecting is cleared, so the next open starts fresh.
		if (combobox.mode === "multiple" && shown != null && shown !== "" && !this.#hadInputClear) {
			this.setInputValue("", this.#details(REASONS.inputClear));
		}
		if (combobox.mode !== "single" || shown == null) {
			return;
		}
		// A popup-inside input starts blank; an outside one shows the selection.
		if (combobox.inputInsidePopup) {
			if (shown !== "") {
				this.setInputValue("", this.#details(REASONS.inputClear));
			}
			return;
		}
		const label = combobox.selectedLabel;
		if (shown !== label) {
			this.setInputValue(label, this.#details(label === "" ? REASONS.inputClear : REASONS.none));
		}
	};

	// A close after the query changed keeps filtering by it while the popup animates out.
	#freezeQuery(query: string, details: Details<T>): void {
		const combobox = this.#combobox;
		const inputQuery = combobox.inputQuery;
		if (combobox.mode === "none") {
			return;
		}
		if (!combobox.inline) {
			inputQuery.setCloseQuery(query);
		}
		if (combobox.mode === "single") {
			// Avoids a flicker when closing with an empty query.
			if (query === "") {
				inputQuery.setChangedAfterOpen(false);
			}
			return;
		}
		const insidePopup = combobox.inputInsidePopup;
		if (insidePopup) {
			combobox.setIndices({ activeIndex: null });
		}
		// An outside input clears at once (the frozen query keeps the list); one inside clears once
		// unmounted, so the list doesn't flash unfiltered during the exit.
		if (!insidePopup || combobox.inline) {
			const press = details.reason === REASONS.itemPress;
			this.setInputValue(
				"",
				this.#details(REASONS.inputClear, details.event, { isItemPress: press }),
			);
		}
	}

	// A reopen interrupting a close: values supplied with the reopen stay; the input of a
	// popup-inside input is cleared when the close owned it.
	#interruptedReopen(isInputChange: boolean): void {
		const combobox = this.#combobox;
		const query = combobox.inputQuery;
		const text = query.text;
		const clearsPendingInput =
			!isInputChange &&
			combobox.inputInsidePopup &&
			!combobox.inline &&
			text !== "" &&
			(text.trim() === query.closeQuery || text === combobox.selectedLabel);
		if (
			!isInputChange &&
			(clearsPendingInput || text === "" || combobox.inputMatchesSelectedValue)
		) {
			query.setChangedAfterOpen(false);
		}
		query.setCloseQuery(null);
		if (clearsPendingInput) {
			this.setInputValue("", this.#details(REASONS.inputClear));
		}
	}

	// 4. Steps
	/**
	 * Opens or closes the popup through the combobox's own change (typing, items, a clear). A typed
	 * opening that is refused drops its pending highlight. Returns whether it went through.
	 */
	requestOpen = (next: boolean, details: Details<T>, source: OpenChangeSource = {}): boolean => {
		const combobox = this.#combobox;
		if (untrack(() => combobox.popup.open) === next) {
			return false;
		}
		// The popup's own details type adds `preventUnmountOnClose`, which the pipeline gives.
		const request = details as Omit<OpenDetails<T>, "preventUnmountOnClose">;
		// An item a key pressed closes the popup without its transitions (`data-instant`).
		const keyboardClick =
			details.reason === REASONS.itemPress && combobox.platformView.keyboardClick(details.event);
		const accepted = combobox.popup.setOpen(next, request, { ...source, keyboardClick });
		if (!accepted && details.reason === REASONS.inputChange) {
			combobox.highlight.discardPendingQuery();
		}
		return accepted;
	};

	/**
	 * Proposes `next` as the input value: `typed` by the user, or an `edit` of the input's own,
	 * whose emptying of an outside input also clears a single selection and may close the popup.
	 */
	setInputValue = (next: string, details: Details<T>, source: ComboboxInputSource = {}): void => {
		untrack(() => {
			if (source.edit) {
				this.#edit(next, details, source.typed ?? false);
			} else {
				this.#setInputValue(next, details, source.typed ?? false);
			}
		});
	};

	#setInputValue(next: string, details: Details<T>, typed: boolean): void {
		const combobox = this.#combobox;
		const query = combobox.inputQuery;
		if (!query.set(next, details)) {
			return;
		}
		// A canceled selection clear must not suppress the close cleanup.
		this.#hadInputClear = details.reason === REASONS.inputClear;
		if (details.reason === REASONS.inputChange) {
			// A controlled popup may ignore a close; typing again proves it stays open.
			if (combobox.popup.open && query.closeQuery !== null) {
				query.setCloseQuery(null);
			}
			if (typed) {
				const hasQuery = next.trim() !== "";
				if (hasQuery) {
					query.setChangedAfterOpen(true);
				}
				// Waits for the filtered items, so `onItemHighlighted` reports the latest item.
				combobox.highlight.queryTyped(hasQuery);
				if (
					hasQuery &&
					combobox.autoHighlight &&
					combobox.activeIndex == null &&
					combobox.expanded
				) {
					combobox.highlight.set(0);
				}
			}
		} else if (details.reason === REASONS.inputClear && next === "" && combobox.inputInsidePopup) {
			// A programmatic clear of an active query: the highlight returns to the selected item.
			combobox.highlight.queryClearedBySelection();
		}
	}

	// An edit of the input's own: an outside input it empties clears a single selection and,
	// without `openOnInputClick`, closes the popup.
	#edit(value: string, details: Details<T>, typed: boolean): void {
		const combobox = this.#combobox;
		// The close freezes the query from before the edit, not the emptied one.
		const query = combobox.query;
		this.#setInputValue(value, details, typed);
		if (details.isCanceled) {
			return;
		}
		if (value === "" && !combobox.inputInsidePopup) {
			const clear = this.#details(REASONS.inputClear, details.event);
			if (combobox.mode === "single") {
				this.setSelectedValue(null, clear);
			}
			if (!combobox.openOnInputClick) {
				this.#closeFrom(query, clear);
			}
		}
	}

	/** Proposes `next` as the selected value; a single outside input then shows its label. */
	setSelectedValue = (next: unknown, details: Details<T>): boolean => {
		const combobox = this.#combobox;
		if (combobox.mode === "none") {
			if (combobox.popup.popupElement != null) {
				this.setInputValue(
					combobox.items.label(next),
					this.#details(details.reason, details.event),
				);
			}
			return !details.isCanceled;
		}
		combobox.selection.setValue(next, details);
		if (details.isCanceled) {
			return false;
		}
		if (combobox.mode === "single" && !combobox.inputInsidePopup) {
			this.setInputValue(combobox.items.label(next), this.#details(details.reason, details.event));
		}
		return true;
	};

	/** An item was pressed: selects it (toggles it in multiple mode). `href` is a pressed link's. */
	selectItem = (itemValue: unknown, event: AnyPlatformEvent<T>, href: string | null): void => {
		untrack(() => this.#selectItem(itemValue, event, href));
	};

	#selectItem(itemValue: unknown, event: AnyPlatformEvent<T>, href: string | null): void {
		const combobox = this.#combobox;
		const details = this.#details(REASONS.itemPress, event);
		// A link handles the press itself; an in-page link closes the popup.
		if (href) {
			if (href.startsWith("#")) {
				this.requestOpen(false, details);
			}
			return;
		}
		if (combobox.mode !== "multiple") {
			// The close freezes the query the press started from, not the label the selection fills.
			const query = combobox.query;
			if (this.setSelectedValue(itemValue, details)) {
				this.#closeFrom(query, details);
			}
			return;
		}
		const selection = combobox.selection;
		const wasSelected = selection.isSelected(itemValue);
		if (!this.setSelectedValue(selection.pressedValue(itemValue), details)) {
			return;
		}
		const filtering = (combobox.platformView.inputText() ?? "").trim() !== "";
		if (!filtering) {
			return;
		}
		if (combobox.inputInsidePopup) {
			this.setInputValue(
				"",
				this.#details(REASONS.inputClear, details.event, { isItemPress: true }),
			);
			// A new selection stays highlighted through the clear; a deselection returns to the anchor.
			if (!wasSelected) {
				combobox.highlight.keepToggled(itemValue);
			}
		} else {
			this.requestOpen(false, details);
		}
	}

	// Closes with `query` as the query to freeze.
	#closeFrom(query: string, details: Details<T>): void {
		this.#eventQuery = query;
		try {
			this.requestOpen(false, details);
		} finally {
			this.#eventQuery = null;
		}
	}

	/** Focus left the combobox: its field is touched and blurred, validating in `onBlur` mode. */
	blurred = (): void => {
		const combobox = this.#combobox;
		combobox.link.blur(untrack(() => combobox.fieldValue));
	};

	// 5. Lifetime
	/**
	 * The reactions to values the owner may change without an intent (a controlled `value` or
	 * `inputValue`, new `items`), and to the list changing under the highlight. Called once by the
	 * store's `connect()`.
	 */
	connect(): void {
		const combobox = this.#combobox;
		const query = combobox.inputQuery;
		// An outside single input without its own value shows the selected label (once per change:
		// the label and the selection may change in the same update).
		const followsLabel = () =>
			combobox.mode === "single" && !query.hasInputValue && !combobox.inputInsidePopup;
		const syncInputToSelectedLabel = () => {
			if (query.text !== combobox.selectedLabel) {
				this.setInputValue(combobox.selectedLabel, this.#details(REASONS.none));
			}
		};
		// A query changed while open (also by a controlled `inputValue`) is the user's own.
		watch(
			() => query.query,
			(current) => {
				if (
					combobox.popup.open &&
					current !== "" &&
					current !== query.initialValue &&
					!combobox.inputMatchesSelectedValue
				) {
					query.setChangedAfterOpen(true);
				}
			},
		);
		// A controlled reopen during the close, after the query's watch: its reset is the last word.
		watch(
			() => combobox.popup.open,
			(open) => {
				if (open && query.closeQuery !== null) {
					this.#interruptedReopen(false);
				}
			},
		);
		// A new selection (also a controlled `value`) is shown by an outside input.
		watch(
			() => combobox.selection.current,
			() => {
				if (followsLabel()) {
					syncInputToSelectedLabel();
				}
			},
		);
		// A new label accessor or new items relabel the selection the input shows.
		watch([() => combobox.selectedLabel, () => combobox.items.data], () => {
			if (followsLabel() && !query.changedAfterOpen) {
				syncInputToSelectedLabel();
			}
		});
		// The list, the query or the open state changed under the highlight.
		watch(
			[
				() => combobox.activeIndex,
				() => combobox.autoHighlight,
				() => combobox.candidates,
				() => combobox.inline,
				() => combobox.popup.open,
				() => query.current,
				() => combobox.listQuery,
			],
			() => combobox.highlight.reconcile(),
			{ lazy: false },
		);
		// An emptied list drops an automatic highlight, so ArrowDown needs one press.
		watch(
			() =>
				combobox.items.hasItems &&
				combobox.autoHighlight !== false &&
				combobox.items.filteredValues.length === 0,
			(empty) => {
				if (empty) {
					combobox.setIndices({ activeIndex: null });
				}
			},
			{ lazy: false },
		);
	}
}
