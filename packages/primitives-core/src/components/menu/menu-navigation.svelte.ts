import { untrack } from "svelte";

import {
	CollectionStore,
	isMainAxisToEndKey,
	stepIndex,
	Typeahead,
	type TypeaheadList,
} from "../../foundation/collection/index.js";
import type {
	AnyPlatformEvent,
	KeyInput,
	OrderService,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
} from "../../foundation/kernel/index.js";
import {
	type HighlightInput,
	type ListFocus,
	ListHighlightReport,
	ListNavigation,
	type ListPopupView,
} from "../../foundation/list/index.js";
import type { MenuParentRules } from "./menu-rules.js";
import type {
	MenuKeyRelay,
	MenuParent,
	MenuRootHighlightEventDetails,
	MenuRootOrientation,
} from "./menu-types.js";

/** The menu's props its highlight reads. */
export interface MenuNavigationProps<T extends PlatformTypes> {
	/** Called with the highlighted item (`undefined` for none) each time it changes. */
	readonly onItemHighlighted:
		| ((item: T["element"] | undefined, details: MenuRootHighlightEventDetails<T>) => void)
		| undefined;
}

/** The menu, as its highlight reads it. Its names are the menu store's own. */
export interface MenuNavigationMenuPort<T extends PlatformTypes> {
	readonly popup: Pick<
		ListPopupView<T>,
		"open" | "positionerElement" | "anchorElement" | "setOpen"
	>;
	/** Where focus returns when the list closes by a key, instead of the trigger. */
	readonly returnFocusTarget: T["element"] | null | undefined;
	readonly disabled: boolean;
	readonly loopFocus: boolean;
	readonly orientation: MenuRootOrientation;
	readonly highlightItemOnHover: boolean;
	/** Whether the keyboard or a screen reader's press opened the menu. */
	readonly keyboardOpen: boolean;
	/** Whether typing jumps to an item. */
	readonly typeaheadEnabled: boolean;
	readonly parentRules: Pick<
		MenuParentRules<T>,
		"listNested" | "openOnArrowKeyDown" | "closeOnTab" | "parentOrientation"
	>;
	/** The filter of a filterable menu, whose input holds real focus. */
	readonly filter: { readonly allowEscape: boolean; readonly resetOnPointerLeave: boolean } | null;
}

/** What a menu's highlight is given once, by the menu. */
export interface MenuNavigationDeps<T extends PlatformTypes> {
	/** The menu. */
	readonly menu: MenuNavigationMenuPort<T>;
	/** Whether the menu is filterable: its input holds real focus while the highlight moves. */
	readonly virtual: boolean;
	/** Where the Menu.Root sits; a submenu hands the keys that step its parent to it. */
	readonly rootParent: MenuParent<T>;
	/** Whether the text runs right to left (the horizontal keys follow it). */
	readonly rtl: () => boolean;
	/** The platform's frames and timers: typing sessions time out. */
	readonly scheduler: Scheduler;
	/** Orders the items as the document does. */
	readonly order: OrderService<T>;
	/** How the platform moves focus to an item and brings it into view. */
	readonly listFocus: ListFocus<T>;
	/** The platform's event for a change no event caused: a highlight an opening sets. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** Where the popup hands the keys it leaves: the active trigger's relay, else the parent's. */
	readonly keyRelay: () => MenuKeyRelay<T> | undefined;
}

/**
 * A menu's highlight: its items in document order, the highlighted one, how the arrow keys, the
 * pointer and typing move it, and where the keys it leaves go. The menu owns it.
 */
export class MenuNavigation<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #menu: MenuNavigationMenuPort<T>;
	readonly #deps: MenuNavigationDeps<T>;

	// 2. Owned objects
	/** The items of the menu, in document order. */
	readonly collection: CollectionStore<T>;
	/** Arrow-key and pointer navigation of the items. */
	readonly listNavigation: ListNavigation<T>;
	/** Tells the app which item is highlighted (`onItemHighlighted`). */
	readonly highlightReport: ListHighlightReport<T, { label: string | undefined }>;
	readonly #typeahead: Typeahead;
	readonly #typeaheadList: TypeaheadList;
	#activeIndex: number | null = $state(null);
	// Bookkeeping nothing renders: whether a typeahead session is in progress.
	#typing = false;

	/** Pure: reads no context. */
	constructor(props: () => MenuNavigationProps<T>, deps: MenuNavigationDeps<T>) {
		const menu = deps.menu;
		this.#menu = menu;
		this.#deps = deps;
		const collection = new CollectionStore<T>({ order: deps.order });
		this.collection = collection;
		// The getters below live in object literals, with their own `this`.
		const navigation = () => this;
		this.highlightReport = new ListHighlightReport<T, { label: string | undefined }>(
			() => ({
				onHighlight: props().onItemHighlighted as
					| ((item: unknown, details: MenuRootHighlightEventDetails<T>) => void)
					| undefined,
				isItemEqualToValue: Object.is,
			}),
			{
				list: {
					get activeIndex() {
						return navigation().activeIndex;
					},
					valueAt: (index) => collection.elementAt(index) ?? undefined,
				},
				changeEvent: deps.changeEvent,
				extra: (index) => ({
					label: index === null ? undefined : collection.label(index),
				}),
			},
		);
		// The popup as the list's navigation reads it: the menu's highlight and items on its popup.
		const popup = menu.popup;
		const listPopup: ListPopupView<T> = {
			get open() {
				return popup.open;
			},
			get positionerElement() {
				return popup.positionerElement;
			},
			get activeIndex() {
				return navigation().activeIndex;
			},
			get anchorElement() {
				return popup.anchorElement;
			},
			get returnFocusTarget() {
				return menu.returnFocusTarget;
			},
			collection,
			navigate: this.navigate,
			setOpen: (open, details, source) => popup.setOpen(open, details, source),
			handToParent: (trigger, key, event) => this.#handToParent(trigger, key, event),
		};
		const virtual = deps.virtual;
		const parentMenu = deps.rootParent.type === "menu";
		this.listNavigation = new ListNavigation<T>(
			() => ({
				enabled: !menu.disabled,
				loop: menu.loopFocus,
				nested: menu.parentRules.listNested(virtual),
				virtual,
				// A keyboard or screen reader opening highlights an item, as a plain menu's does.
				focusItemOnOpen: virtual ? menu.keyboardOpen : undefined,
				allowEscape: this.#allowEscape(),
				// A filterable submenu opens from its own wiring: the list's would also react to the
				// parent's forwarded cross-axis keys while closed.
				openOnArrowKeyDown: !(virtual && parentMenu) && menu.parentRules.openOnArrowKeyDown,
				closeOnTab: menu.parentRules.closeOnTab,
				resetOnPointerLeave: menu.filter?.resetOnPointerLeave ?? true,
				orientation: menu.orientation,
				// The input sits above a filterable menu's list: its trigger opens on the vertical keys.
				triggerOrientation: virtual ? "vertical" : menu.orientation,
				parentOrientation: menu.parentRules.parentOrientation,
				rtl: deps.rtl(),
				focusItemOnHover: menu.highlightItemOnHover,
			}),
			{
				popup: listPopup,
				scheduler: deps.scheduler,
				focus: deps.listFocus,
			},
		);
		this.#typeahead = new Typeahead(() => ({ onTyping: (typing) => (this.#typing = typing) }), {
			scheduler: deps.scheduler,
		});
		this.#typeaheadList = {
			get size() {
				return collection.size;
			},
			facts: (index) => collection.facts(index),
			get activeIndex() {
				return navigation().activeIndex;
			},
			selectedIndex: null,
			get open() {
				return popup.open;
			},
		};
	}

	/** The highlighted item's index. */
	get activeIndex(): number | null {
		return this.#activeIndex;
	}

	/** Whether a typeahead session is in progress (Space then types instead of pressing). */
	get typing(): boolean {
		return this.#typing;
	}

	/**
	 * Where the popup hands the keys it leaves: the active trigger's relay (a menubar's), or the
	 * parent menu's.
	 */
	get keyRelay(): MenuKeyRelay<T> | undefined {
		return this.#deps.keyRelay();
	}

	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean {
		return index !== -1 && this.#activeIndex === index;
	}

	// 4. Intents
	/** Highlights the item at `index` (or none), moved by `input` for `onItemHighlighted`. */
	highlight = (index: number | null, input?: HighlightInput, event?: AnyPlatformEvent<T>): void => {
		untrack(() => {
			if (index !== this.#activeIndex) {
				this.highlightReport.moved(input, event);
			}
			this.#activeIndex = index;
		});
	};

	/** List navigation moved the highlight to `index`, by `input`. */
	navigate = (
		index: number | null,
		input: HighlightInput,
		event: AnyPlatformEvent<T> | undefined,
	): void => {
		this.highlight(index, input, event);
	};

	/** Highlights the item `element`, if it is one of the menu's. */
	highlightItem = (
		element: T["element"] | null,
		input: HighlightInput,
		event?: AnyPlatformEvent<T>,
	): void => {
		const index = untrack(() => this.collection.indexOf(element));
		if (index > -1) {
			this.highlight(index, input, event);
		}
	};

	/**
	 * Steps the highlight from `item` with a main-axis arrow `key`, as the menu's list navigation
	 * steps. Returns the newly highlighted item, or `null` when the step leaves the list (a
	 * filterable menu whose keys escape to its input keeps its highlight then).
	 */
	stepHighlight = (
		item: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): T["element"] | null =>
		untrack(() => {
			const collection = this.collection;
			const index = stepIndex(collection, collection.indexOf(item), {
				decrement: !isMainAxisToEndKey(key, this.#menu.orientation, this.#deps.rtl()),
				loop: this.#menu.loopFocus,
				allowEscape: this.#allowEscape(),
				disabledIndices: [],
			});
			const next = collection.elementAt(index);
			if (next != null) {
				this.highlight(index, "keyboard", event);
			}
			return next;
		});

	/**
	 * A key went down on the trigger or the popup: typing jumps to an item, highlighting it while
	 * open. Returns whether to stop the key.
	 */
	typeaheadKeyDown = (
		input: KeyInput,
		event: PlatformEvent<T, typeof REASONS.keyboard>,
	): boolean => {
		if (!untrack(() => this.#menu.typeaheadEnabled)) {
			return false;
		}
		const result = this.#typeahead.keyDown(input, this.#typeaheadList);
		const match = result.match;
		if (match !== null && untrack(() => this.#typeaheadList.open)) {
			this.highlight(match, "keyboard", event);
		}
		return result.stop;
	};

	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut = (staysInside: boolean): void => {
		if (untrack(() => this.#menu.typeaheadEnabled)) {
			this.#typeahead.focusOut(staysInside);
		}
	};

	/** The menu opened or closed: a typing session ends. */
	openChanged = (open: boolean): void => {
		this.#typeahead.openChanged(open, null);
	};

	// With `loop`, whether an arrow past an end of a filterable menu's list clears the highlight.
	#allowEscape(): boolean {
		const menu = this.#menu;
		return this.#deps.virtual && menu.loopFocus && (menu.filter?.allowEscape ?? false);
	}

	// A nested list closed with a key that also steps this submenu's parent: the parent moves its
	// highlight on from `trigger`. A plain parent focuses the item; a filterable one keeps focus on
	// its input, where focus returns.
	#handToParent(
		trigger: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): boolean | T["element"] {
		const root = this.#deps.rootParent;
		if (root.type !== "menu") {
			return false;
		}
		const next = root.store.stepHighlight(trigger, key, event);
		return root.store.filter !== null ? false : (next ?? false);
	}

	// 5. Lifetime
	/**
	 * Starts the list navigation. Called once by the menu's `connect()`, after its own effects; the
	 * menu connects `collection` and `highlightReport` before them.
	 */
	connect(): void {
		this.listNavigation.connect();
		// Pending typing never outlives the menu.
		$effect(() => () => this.#typeahead.stop());
	}
}
