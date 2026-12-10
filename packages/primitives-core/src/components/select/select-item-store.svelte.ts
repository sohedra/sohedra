import { CollectionItem } from "../../foundation/collection/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { SelectStore } from "./select-store.svelte.js";
import type { SelectItemMetadata, SelectItemPressEvent, SelectItemState } from "./select-types.js";

/** The Select.Item props the store reads. */
export interface SelectItemStoreProps {
	/** The item's value. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean;
}

/** What an item is given once, when it is built. */
export interface SelectItemStoreDeps<T extends PlatformTypes> {
	/** The select the item belongs to. */
	readonly select: SelectStore<T>;
}

/** What the platform saw of a click on an item. */
export interface SelectItemClick {
	/** Whether the click came from the keyboard or a screen reader. */
	readonly virtual: boolean;
	/** Whether the click names a pointer type. */
	readonly pointer: boolean;
	/** Whether no pointer gesture made the click (a key, assistive technology or a script). */
	readonly keyboardClick: boolean;
}

/** One item of a select: its place in the list, its state, and which presses select it. */
export class SelectItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SelectItemStoreProps;
	readonly #select: SelectStore<T>;

	// 2. Owned objects
	/** The item's place in the select's collection. */
	readonly entry: CollectionItem<T, SelectItemMetadata<T>>;
	#textElement: T["element"] | null = $state.raw(null);
	// Bookkeeping nothing renders: the pointer of the last press, and whether a mouse press began
	// on the item (only then does its click select).
	#pointerType = "mouse";
	#pressBeganHere = false;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The item's index in the select's collection. */
	get index(): number {
		return this.entry.index;
	}
	/** Whether the item ignores user interaction: its own prop, or its select's. */
	readonly disabled: boolean = $derived.by(() => this.#select.disabled || this.#props().disabled);
	/** Whether the item's value is selected. */
	readonly selected: boolean = $derived.by(() =>
		this.#select.selection.isSelected(this.#props().value),
	);
	/** Whether the item is highlighted. */
	readonly highlighted: boolean = $derived.by(() => this.#select.isActive(this.index));
	/** The item's tab stop: only the highlighted item of an open select takes focus by Tab. */
	readonly tabIndex: 0 | -1 = $derived.by(() =>
		this.#select.popup.open && this.highlighted ? 0 : -1,
	);
	/** The Item part's state. */
	readonly state: SelectItemState = $derived.by(() => ({
		disabled: this.disabled,
		selected: this.selected,
		highlighted: this.highlighted,
	}));

	/** Pure: takes the item's place in render order from its select's collection. */
	constructor(props: () => SelectItemStoreProps, deps: SelectItemStoreDeps<T>) {
		this.#props = props;
		this.#select = deps.select;
		// One object for the item's life, so the registration stays: its getters are read when the
		// select needs them.
		const item = () => this;
		const metadata: SelectItemMetadata<T> = {
			get value() {
				return props().value;
			},
			get textElement() {
				return item().#textElement;
			},
		};
		this.entry = new CollectionItem(() => ({ metadata }), { collection: deps.select.collection });
	}

	/** The item's Select.ItemText element, which item-aligned placement lines up. */
	get textElement(): T["element"] | null {
		return this.#textElement;
	}

	// 4. Intents
	/** Select.ItemText's element, or `null` once it is gone. */
	setTextElement = (element: T["element"] | null): void => {
		this.#textElement = element;
	};

	/** A pointer entered the item. */
	pointerEntered = (pointerType: string): void => {
		this.#pointerType = pointerType;
	};

	/** A press began on the item: a click that follows may select it. */
	pressStarted = (pointerType: string): void => {
		this.#pointerType = pointerType;
		this.#pressBeganHere = true;
		this.#select.mouseUp.resetDrag();
	};

	/** The pointer moved over the item with its main button held. */
	dragged = (movementY: number): void => {
		this.#select.mouseUp.dragged(movementY);
	};

	/**
	 * A key went down on the item: it becomes the highlight. Returns whether the key belongs to a
	 * typeahead session in progress (a Space then types instead of pressing).
	 */
	keyDown = (key: string): boolean => {
		this.#select.setActiveIndex(this.index);
		return key === " " && this.#select.typing;
	};

	/**
	 * A click. A mouse click selects only when its press began on the item, since opening can put
	 * an item under the pointer (except in a filterable select); a virtual click selects when it
	 * names a pointer or the item is highlighted. Returns whether the value changed.
	 */
	press = (click: SelectItemClick, event: SelectItemPressEvent<T>): boolean => {
		const mouse = this.#pointerType !== "touch";
		const virtualPress = mouse && click.virtual && (click.pointer || this.highlighted);
		// A filterable popup never covers the trigger, and a screen reader's cursor presses an item
		// without highlighting it.
		const strayMouseClick =
			mouse && !virtualPress && !this.#pressBeganHere && this.#select.filter === null;
		this.#pressBeganHere = false;
		if (this.disabled || strayMouseClick) {
			return false;
		}
		return this.#select.pressItem(this.#props().value, event, {
			keyboardClick: click.keyboardClick,
		});
	};

	/**
	 * A press that began on the trigger was released on the item. Returns whether the platform
	 * focuses and clicks the item now; it then calls {@link releaseHandled}.
	 */
	released = (): boolean => {
		this.#select.mouseUp.resetDrag();
		if (this.disabled || this.#pointerType === "touch" || this.#pressBeganHere) {
			return false;
		}
		if (!this.#select.mouseUp.allows(this.selected)) {
			return false;
		}
		this.#pressBeganHere = true;
		return true;
	};

	/** The click the platform made for a release is over. */
	releaseHandled = (): void => {
		this.#pressBeganHere = false;
	};
}
