import { flushSync } from "svelte";

import { CollectionItem, type CollectionStore } from "../../foundation/collection/index.js";
import type { AnyPlatformEvent, PlatformTypes } from "../../foundation/kernel/index.js";
import type { ItemEqualityComparer } from "../../foundation/list/index.js";
import type { ComboboxItemPress } from "./combobox-item-press.js";
import { comboboxItemIndex } from "./combobox-rules.js";
import type {
	ComboboxItemMetadata,
	ComboboxItemState,
	ComboboxSelectionMode,
} from "./combobox-types.js";

/** The Combobox.Item props the store reads. */
export interface ComboboxItemStoreProps {
	/** The item's value. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean;
	/** The item's index in the list, in place of its place in document order. */
	readonly index: number | undefined;
}

/** A combobox, as its items read it. */
export interface ComboboxItemComboboxPort<T extends PlatformTypes> {
	/** The rendered items, in document order, with their values. */
	readonly collection: CollectionStore<T, ComboboxItemMetadata>;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	/** How the combobox selects: one value, several, or none. */
	readonly mode: ComboboxSelectionMode;
	/** Whether pressing an item submits the owning form. */
	readonly submitOnItemClick: boolean;
	/** Whether the app virtualizes the items. */
	readonly virtualized: boolean;
	/** The filtered items' values, which a virtualized item finds its index among. */
	readonly items: { readonly filteredValues: readonly unknown[] };
	/** Whether two item values are the same item's. */
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** Whether `itemValue` is selected. */
	isSelected(itemValue: unknown): boolean;
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** Selects `itemValue` for a press; `href` is a pressed link's. */
	selectItem(itemValue: unknown, event: AnyPlatformEvent<T>, href: string | null): void;
	/** Submits the combobox's form. */
	submitForm(): void;
}

/** What an item is given once, when it is built. */
export interface ComboboxItemStoreDeps<T extends PlatformTypes> {
	/** The combobox the item belongs to. */
	readonly combobox: ComboboxItemComboboxPort<T>;
	/** The presses its items follow together. */
	readonly press: ComboboxItemPress<T>;
}

/**
 * One item of a combobox: its place in the list, its state, and the presses that select it. The
 * input keeps focus, so a press never moves it.
 */
export class ComboboxItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxItemStoreProps;
	readonly #combobox: ComboboxItemComboboxPort<T>;
	readonly #press: ComboboxItemPress<T>;

	// 2. Owned objects
	/** The item's place in the combobox's collection. */
	readonly entry: CollectionItem<T, ComboboxItemMetadata>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The item's index in the combobox's collection. */
	get index(): number {
		return this.entry.index;
	}
	// The index the item registers at, or `undefined` for its place in document order.
	readonly #fixedIndex: number | undefined = $derived.by(() =>
		comboboxItemIndex({
			index: this.#props().index,
			virtualized: this.#combobox.virtualized,
			value: this.#props().value,
			filteredValues: this.#combobox.items.filteredValues,
			isItemEqualToValue: this.#combobox.isItemEqualToValue,
		}),
	);
	/** Whether the item ignores user interaction: its own prop, or its combobox's. */
	readonly disabled: boolean = $derived.by(() => this.#combobox.disabled || this.#props().disabled);
	/** Whether the part takes the user's changes. */
	readonly interactive: boolean = $derived.by(() => !this.disabled && !this.#combobox.readOnly);
	/** Whether the combobox selects items (an autocomplete doesn't). */
	readonly selectable: boolean = $derived.by(() => this.#combobox.mode !== "none");
	/** Whether the item's value is selected. */
	readonly selected: boolean = $derived.by(
		// A JavaScript comparator may answer `undefined` for a non-match.
		() => this.selectable && Boolean(this.#combobox.isSelected(this.#props().value)),
	);
	/** Whether the item is highlighted. */
	readonly highlighted: boolean = $derived.by(() => this.#combobox.isActive(this.index));
	/** The Item part's state. */
	readonly state: ComboboxItemState = $derived.by(() => ({
		disabled: this.disabled,
		selected: this.selected,
		highlighted: this.highlighted,
	}));

	/**
	 * Pure: takes the item's place in render order from its combobox's collection, unless it starts
	 * with a fixed index.
	 */
	constructor(props: () => ComboboxItemStoreProps, deps: ComboboxItemStoreDeps<T>) {
		this.#props = props;
		this.#combobox = deps.combobox;
		this.#press = deps.press;
		// One object for the item's life, so the registration stays: its getter is read when the
		// combobox needs it.
		const metadata: ComboboxItemMetadata = {
			get value() {
				return props().value;
			},
		};
		this.entry = new CollectionItem(() => ({ metadata, index: this.#fixedIndex }), {
			collection: deps.combobox.collection,
		});
	}

	// 4. Intents
	/**
	 * The item was pressed (a click, or a drag released on it): selects it, then submits the form
	 * with `submitOnItemClick`. `href` is a pressed link's. Returns whether it acted.
	 */
	press = (event: AnyPlatformEvent<T>, href: string | null): boolean => {
		const combobox = this.#combobox;
		if (!this.interactive) {
			return false;
		}
		combobox.selectItem(this.#props().value, this.#press.takeSelectionEvent() ?? event, href);
		if (combobox.submitOnItemClick) {
			// The value reaches the form's inputs before the form submits.
			flushSync();
			combobox.submitForm();
		}
		return true;
	};

	/** A primary pointer went down on the item: a release here is then its click's. */
	pressStarted = (): void => {
		this.#press.pressStarted(this.entry.element);
	};

	/**
	 * A press was released on the item: a drag of the main button that began elsewhere selects the
	 * highlighted item. Returns whether it acted.
	 */
	released = (event: AnyPlatformEvent<T>, source: { readonly primary: boolean }): boolean => {
		const startedHere = this.#press.takePressedItem() === this.entry.element;
		return source.primary && !startedHere && this.highlighted && this.press(event, null);
	};
}
