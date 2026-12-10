import {
	FilterInputModality,
	type FilterKeyAction,
	type FilterMatch,
	FilterMatches,
	type FilterMatchesListPort,
	FilterQuery,
	type FilterQueryPopupPort,
	type FilterQueryProps,
	filterKeyAction,
} from "../../foundation/filter/index.js";
import {
	type Bound,
	type KeyInput,
	type LocaleService,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import { findItemIndex, type ItemEqualityComparer } from "../../foundation/list/index.js";
import type { OpenChangeSource } from "../../foundation/popup-base/index.js";

/** The Select.FilterProvider props the filter reads. Its `value` binding comes beside them. */
export interface SelectFilterProps<T extends PlatformTypes> extends FilterQueryProps<T> {
	/** The match: `undefined` for the locale's, `null` when the app filters the items itself. */
	readonly filter: FilterMatch | null | undefined;
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always" | undefined;
	/** The locale the default match compares in. */
	readonly locale: unknown;
}

/** What Select.FilterProvider hands the select it wraps. */
export interface SelectFilterProviderPort<T extends PlatformTypes> {
	/** The provider's props. */
	readonly props: () => SelectFilterProps<T>;
	/** The `value` binding: the query. */
	readonly value: Bound<string | undefined>;
}

/** The select a filter belongs to, as the filter reads it. Its names are the select store's own. */
export interface SelectFilterModeSelectPort {
	readonly popup: FilterQueryPopupPort;
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** Highlights the item at `index`, or none. */
	setActiveIndex(index: number | null): void;
	readonly collection: { readonly elements: readonly unknown[] };
	readonly selection: {
		readonly values: readonly unknown[];
		readonly isItemEqualToValue: ItemEqualityComparer;
	};
}

/** What a select's filter is given once, by the select. */
export interface SelectFilterModeDeps<T extends PlatformTypes> {
	/** The select the filter belongs to. */
	readonly select: SelectFilterModeSelectPort;
	/** The services the filter uses: the collator for its matching, and timers. */
	readonly platform: { readonly locale: LocaleService; readonly scheduler: Scheduler };
	/** The platform's event for a change no event caused: the clear after a close. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/**
 * A select inside Select.FilterProvider: its query, the items the query keeps, its input's focus
 * ring, whether the keyboard opened it, and what a key on its input does. The select owns it.
 */
export class SelectFilterMode<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: SelectFilterProviderPort<T>;
	readonly #select: SelectFilterModeSelectPort;
	readonly #popup: FilterQueryPopupPort;
	readonly #list: FilterMatchesListPort;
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
	constructor(provider: SelectFilterProviderPort<T>, deps: SelectFilterModeDeps<T>) {
		const { select, platform } = deps;
		const popup = select.popup;
		this.#provider = provider;
		this.#select = select;
		this.#popup = popup;
		this.#scheduler = platform.scheduler;
		this.#keyboardOpenTimeout = new Timeout(platform.scheduler);
		// The select's highlight and rendered items, as the matches read them.
		const list: FilterMatchesListPort = {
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
			closeEvent: deps.changeEvent,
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
	keyAction(input: KeyInput, hasText: boolean): FilterKeyAction {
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

	/** The clear button was pressed. */
	clear = (event: PlatformEvent<T, typeof REASONS.clearPress>): void => {
		if (this.query.clear(event) && !this.autoHighlight) {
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
	opened = (reason: string, source: OpenChangeSource): void => {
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
