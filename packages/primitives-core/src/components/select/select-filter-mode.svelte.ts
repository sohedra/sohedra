import {
	FilterInputModality,
	type FilterKeyAction,
	FilterMatches,
	type FilterMatchesListView,
	FilterQuery,
	type FilterQueryPopupView,
	filterKeyAction,
} from "../../foundation/filter/index.js";
import {
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import { findItemIndex } from "../../foundation/list/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import type {
	SelectFilterProviderView,
	SelectFilterModeSelectView,
	SelectFilterModeDeps,
} from "./select-types.js";

/**
 * A select inside Select.FilterProvider: its query, the items the query keeps, its input's focus
 * ring, whether the keyboard opened it, and what a key on its input does. The select owns it.
 */
export class SelectFilterMode<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: SelectFilterProviderView<T>;
	readonly #select: SelectFilterModeSelectView;
	readonly #popup: FilterQueryPopupView;
	readonly #list: FilterMatchesListView;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	/** The input's query and its life across a close. */
	readonly query: FilterQuery<T>;
	/** The items the query keeps. */
	readonly matches: FilterMatches;
	/** Whether the input shows its focus ring. */
	readonly modality: FilterInputModality;
	readonly #keyboardOpenTimeout: Timeout;
	#keyboardOpen = $state(false);
	#inputElement: T["element"] | null = $state.raw(null);
	#listId: string | undefined = $state(undefined);
	// Bookkeeping nothing renders: whether the last press on the trigger came from a screen reader.
	#virtualPress = false;

	// 3. State
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always" = $derived.by(
		() => this.#provider.props().autoHighlight ?? false,
	);
	/** Whether the list starts at the selected item: no query, and none typed in this opening. */
	readonly navigateFromSelected: boolean = $derived.by(
		() => this.query.value === "" && !this.query.edited,
	);
	/** Whether the keyboard opened the popup (an arrow key, or a press without a pointer). */
	get keyboardOpen(): boolean {
		return this.#keyboardOpen;
	}
	/** Select.Input's element, which holds focus while the popup is open. */
	get inputElement(): T["element"] | null {
		return this.#inputElement;
	}
	/** The id Select.List renders, which the input controls. */
	get listId(): string | undefined {
		return this.#listId;
	}
	/** Whether the last press on the trigger came from a screen reader. */
	get virtualPress(): boolean {
		return this.#virtualPress;
	}

	/** Pure: reads the binding once, for the initial query. */
	constructor(provider: SelectFilterProviderView<T>, deps: SelectFilterModeDeps<T>) {
		const { select, platform } = deps;
		const popup = select.popup;
		this.#provider = provider;
		this.#select = select;
		this.#popup = popup;
		this.#scheduler = platform.scheduler;
		this.#keyboardOpenTimeout = new Timeout(platform.scheduler);
		// The select's highlight and rendered items, as the matches read them.
		const list: FilterMatchesListView = {
			get mounted() {
				return popup.mounted;
			},
			get activeIndex() {
				return select.activeIndex;
			},
			get elements() {
				return select.collection.elements;
			},
			setActiveIndex: (index) => select.setActiveIndex(index),
		};
		this.#list = list;
		this.query = new FilterQuery<T>(provider.props, {
			value: provider.value,
			popup,
			closeEvent: deps.platform.events.none,
		});
		const query = this.query;
		this.matches = new FilterMatches(
			() => {
				const props = provider.props();
				return {
					open: popup.open,
					// A query kept while closed would leave only its matches for the trigger's typeahead.
					query: popup.mounted ? query.shown : "",
					filter: props.filter,
					autoHighlight: props.autoHighlight ?? false,
					locale: props.locale,
				};
			},
			{ list, locale: platform.locale },
		);
		this.modality = new FilterInputModality(() => ({
			open: popup.open,
			openedByKeyboard: this.#keyboardOpen,
			hasHighlight: list.activeIndex != null,
		}));
	}

	/**
	 * What a key on the input does, given whether the input has text. A closing popup, whose input
	 * still has focus, ignores every key.
	 */
	keyAction(input: KeyFacts, hasText: boolean): FilterKeyAction {
		if (!this.#popup.open) {
			return "ignore";
		}
		return filterKeyAction(input, {
			orientation: "vertical",
			rtl: false,
			hasHighlight: this.#list.activeIndex != null,
			highlightOpensSubmenu: false,
			hasText,
		});
	}

	/** Whether Clear ignores user interaction: by its own `disabled`, or its select's. */
	clearDisabled(own: boolean): boolean {
		return this.#select.disabled || own;
	}

	// 4. Intents
	/** Select.Input's element, or `null` once it is gone. */
	setInputElement = (element: T["element"] | null): void => {
		this.#inputElement = element;
	};

	/** The id Select.List renders, or `undefined` once it is gone. */
	setListId = (id: string | undefined): void => {
		this.#listId = id;
	};

	/** The input's text changed: a change the app lets through drops a positional highlight. */
	edit = (text: string, event: PlatformEvent<T, typeof REASONS.inputChange>): void => {
		if (this.query.edit(text, event) && !this.autoHighlight) {
			this.#list.setActiveIndex(null);
		}
	};

	/**
	 * The input took focus. Focus coming back from an item means the user moved back on purpose, so
	 * the highlight goes, unless a refocus continues the interaction or the highlight is automatic.
	 */
	inputFocused = (fromItem: boolean, refocusing: boolean): void => {
		this.modality.focused();
		if (this.autoHighlight === "always" || refocusing || !fromItem) {
			return;
		}
		this.#list.setActiveIndex(null);
	};

	/** The clear button, with its own `disabled`, was pressed; refused while Clear is disabled. */
	clear = (
		button: { readonly disabled: boolean },
		event: PlatformEvent<T, typeof REASONS.clearPress>,
	): void => {
		if (!this.clearDisabled(button.disabled) && this.query.clear(event) && !this.autoHighlight) {
			this.#list.setActiveIndex(null);
		}
	};

	/**
	 * An item press toggled `itemValue` in a multiple select: the query clears, and the item stays
	 * highlighted once the cleared list has rendered.
	 */
	itemToggled = (itemValue: unknown, event: PlatformEvent<T, typeof REASONS.inputClear>): void => {
		if (!this.query.clearAfterItemPress(event)) {
			return;
		}
		// The items the clear mounts render first, and each resets the positional highlight.
		this.#scheduler.microtask(() => {
			if (!this.#popup.open || this.query.shown !== "") {
				return;
			}
			const { values, isItemEqualToValue } = this.#select.selection;
			const index = findItemIndex(values, itemValue, isItemEqualToValue);
			if (index !== -1) {
				this.#list.setActiveIndex(index);
			}
		});
	};

	/** A pointer went down on the trigger: `virtual` when a screen reader made it. */
	triggerPressed = (virtual: boolean): void => {
		this.#virtualPress = virtual;
	};

	/** The popup opened, by `reason`: an arrow key, or a press without a pointer, is the keyboard. */
	opened = (reason: string, source: OpenChangeFacts): void => {
		this.#keyboardOpen =
			reason === REASONS.listNavigation ||
			(reason === REASONS.triggerPress && source.keyboardClick === true);
	};

	// 5. Lifetime
	/**
	 * The query's close timing, the matching, the input's focus ring, and the end of a keyboard
	 * opening. Called once by the select's `connect()`, before its list navigation connects.
	 */
	connect(): void {
		this.query.connect();
		this.matches.connect();
		this.modality.connect();
		// A close from outside ends a keyboard opening; one that an app's bound `open` ignored is
		// forgotten a task later, so the next opening by the app doesn't look like one.
		watch.pre(
			[() => this.#popup.open, () => this.#keyboardOpen],
			([open, keyboardOpen], [wasOpen]) => {
				if (!open && wasOpen) {
					this.#keyboardOpen = false;
				} else if (!open && keyboardOpen) {
					this.#keyboardOpenTimeout.start(0, () => {
						if (!this.#popup.open) {
							this.#keyboardOpen = false;
						}
					});
				}
			},
		);
		// Clears the pending keyboard-opening reset when the select goes.
		$effect(() => () => this.#keyboardOpenTimeout.clear());
	}
}
