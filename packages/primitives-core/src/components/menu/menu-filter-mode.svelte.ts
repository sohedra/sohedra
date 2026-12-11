import {
	FilterInputModality,
	type FilterKeyAction,
	FilterMatches,
	type FilterMatchesListView,
	FilterQuery,
	filterKeyAction,
} from "../../foundation/filter/index.js";
import {
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import type {
	MenuInputState,
	MenuFilterProviderView,
	MenuFilterModeMenuView,
	MenuFilterModeDeps,
} from "./menu-types.js";

/**
 * A menu inside Menu.FilterProvider: its query, the items the query keeps, its input, which holds
 * real focus while the items are highlighted through `aria-activedescendant`, and what a key on
 * the input does. The menu owns it.
 */
export class MenuFilterMode<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #provider: MenuFilterProviderView<T>;
	readonly #menu: MenuFilterModeMenuView;

	// 2. Owned objects
	/** The input's query and its life across a close. */
	readonly query: FilterQuery<T>;
	/** The items the query keeps. */
	readonly matches: FilterMatches;
	/** Whether the input shows its focus ring. */
	readonly modality: FilterInputModality;
	#inputElement: T["element"] | null = $state.raw(null);
	#inputFocused = $state(false);
	#listId: string | undefined = $state(undefined);
	// Bookkeeping nothing renders: whether the last press on the input came from a screen reader.
	#virtualPress = false;

	// 3. State
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always" = $derived.by(
		() => this.#provider.props().autoHighlight ?? false,
	);
	/**
	 * Whether the arrow keys can leave the list for the input: not while the filter highlights
	 * automatically, which keeps the highlight in the list.
	 */
	readonly allowEscape: boolean = $derived.by(() => !this.autoHighlight);
	/** The Input part's state: its focus ring shows until keyboard navigation highlights an item. */
	readonly inputState: MenuInputState = $derived.by(() => ({
		highlighted: this.modality.highlighted,
	}));
	/** Whether the pointer leaving an item clears its highlight: not with `always`. */
	readonly resetOnPointerLeave: boolean = $derived.by(() => this.autoHighlight !== "always");
	/** Menu.Input's element, which holds focus while the popup is open. */
	get inputElement(): T["element"] | null {
		return this.#inputElement;
	}
	/** Whether the input has focus. */
	get inputHasFocus(): boolean {
		return this.#inputFocused;
	}
	/** Whether the input shows its focus ring (`data-highlighted`). */
	get inputFocusVisible(): boolean {
		return this.modality.highlighted;
	}
	/** The id Menu.List renders, which the input and the triggers point at. */
	get listId(): string | undefined {
		return this.#listId;
	}
	/** Whether the last press on the input came from a screen reader. */
	get virtualPress(): boolean {
		return this.#virtualPress;
	}

	/** Pure: reads the binding once, for the initial query. */
	constructor(provider: MenuFilterProviderView<T>, deps: MenuFilterModeDeps<T>) {
		const { menu, platform } = deps;
		const popup = menu.popup;
		this.#provider = provider;
		this.#menu = menu;
		// The menu's highlight and rendered items, as the matches read them.
		const list: FilterMatchesListView = {
			get mounted() {
				return popup.mounted;
			},
			get activeIndex() {
				return menu.activeIndex;
			},
			get elements() {
				return menu.collection.elements;
			},
			setActiveIndex: (index) => menu.highlight(index),
		};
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
					query: query.shown,
					filter: props.filter,
					autoHighlight: props.autoHighlight ?? false,
					locale: props.locale,
				};
			},
			{ list, locale: platform.locale },
		);
		this.modality = new FilterInputModality(() => ({
			open: popup.open,
			openedByKeyboard: menu.keyboardOpen,
			hasHighlight: menu.activeIndex != null,
		}));
	}

	/**
	 * What a key on the input does, given whether the input has text and where its caret is. A
	 * closing popup ignores every key; `highlightOpensSubmenu`: the highlighted item is a submenu
	 * trigger.
	 */
	keyAction(
		input: KeyFacts,
		facts: {
			readonly hasText: boolean;
			readonly highlightOpensSubmenu: boolean;
			readonly caretAtStart: boolean;
			readonly caretAtEnd: boolean;
		},
	): FilterKeyAction {
		if (!this.#menu.popup.open) {
			return "ignore";
		}
		return filterKeyAction(input, {
			orientation: this.#menu.orientation,
			rtl: this.#menu.rtl,
			hasHighlight: this.#menu.activeIndex != null,
			...facts,
		});
	}

	/** Whether Clear ignores user interaction: by its own `disabled`, or its menu's. */
	clearDisabled(own: boolean): boolean {
		return this.#menu.disabled || own;
	}

	// 4. Intents
	/** Menu.Input's element, or `null` once it is gone. */
	setInputElement = (element: T["element"] | null): void => {
		this.#inputElement = element;
	};

	/** The id Menu.List renders, or `undefined` once it is gone. */
	setListId = (id: string | undefined): void => {
		this.#listId = id;
	};

	/**
	 * The input took focus. Focus coming back from an item (a screen reader followed
	 * `aria-activedescendant` onto it) means the user moved back on purpose, so the highlight goes,
	 * unless it was a refocus that continues the interaction or the highlight is automatic.
	 */
	inputFocused = (fromItem: boolean, refocusing: boolean): void => {
		this.#inputFocused = true;
		this.modality.focused();
		if (this.autoHighlight === "always" || refocusing || !fromItem) {
			return;
		}
		this.#menu.highlight(null);
	};

	/** The input lost focus. */
	inputBlurred = (): void => {
		this.#inputFocused = false;
		this.modality.blurred();
	};

	/** A pointer went down on the input or a trigger: `virtual` when a screen reader made it. */
	pressed = (virtual: boolean): void => {
		this.#virtualPress = virtual;
	};

	/** The input's text changed: a change the app lets through drops a positional highlight. */
	edit = (text: string, event: PlatformEvent<T, typeof REASONS.inputChange>): void => {
		if (this.query.edit(text, event)) {
			this.matches.edited();
		}
	};

	/** The clear button, with its own `disabled`, was pressed; refused while Clear is disabled. */
	clear = (
		button: { readonly disabled: boolean },
		event: PlatformEvent<T, typeof REASONS.clearPress>,
	): void => {
		if (!this.clearDisabled(button.disabled) && this.query.clear(event)) {
			this.matches.edited();
		}
	};

	// 5. Lifetime
	/** The query's close timing, the matching and the input's focus ring. Called once by the menu. */
	connect(): void {
		this.query.connect();
		this.matches.connect();
		this.modality.connect();
		// A closed menu's input no longer has focus.
		watch(
			() => this.#menu.popup.open,
			(open) => {
				if (!open) {
					this.#inputFocused = false;
				}
			},
			{ lazy: true },
		);
	}
}
