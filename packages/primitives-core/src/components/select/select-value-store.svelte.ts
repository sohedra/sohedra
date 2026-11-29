import { untrack } from "svelte";

import type { CollectionStore } from "../../foundation/collection/index.js";
import { FieldControlLink, type FieldRootView } from "../../foundation/form/index.js";
import {
	type Bound,
	CommittedValue,
	Controllable,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
} from "../../foundation/kernel/index.js";
import {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	findSelectionIndex,
	isSelectedValueDirty,
	type ItemEqualityComparer,
	removeItem,
	stringifyAsLabel,
	stringifyAsValue,
} from "../../foundation/list/index.js";
import type {
	SelectItemMetadata,
	SelectItems,
	SelectRootChangeEventDetails,
} from "./select-types.js";

type ToString = ((item: unknown) => string) | undefined;

/** The Select.Root props the value reads. The `value` binding is one of the deps. */
export interface SelectValueStoreProps<T extends PlatformTypes> {
	/** The value the select starts with while `value` is unset. */
	readonly defaultValue: unknown;
	/** Called with a proposed value, before it is written; it may cancel the change. */
	readonly onValueChange:
		| ((value: unknown, details: SelectRootChangeEventDetails<T>) => void)
		| undefined;
	/** The select's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** Whether the value is a list of the selected item values. */
	readonly multiple: boolean | undefined;
	/** The items the Value part reads labels from. */
	readonly items: SelectItems | undefined;
	/** Turns an item value into the label the trigger shows. */
	readonly itemToStringLabel: ToString;
	/** Turns an item value into the string a form submits. */
	readonly itemToStringValue: ToString;
	/** Whether an item value matches the selected value; `Object.is` when unset. */
	readonly isItemEqualToValue: ItemEqualityComparer | undefined;
}

/** What the value reads of its select. The names are the select store's own. */
export interface SelectValueView<T extends PlatformTypes> {
	readonly open: boolean;
	readonly disabled: boolean;
	readonly collection: CollectionStore<T, SelectItemMetadata<T>>;
}

/** What the value is given once, by its select. */
export interface SelectValueStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The select it belongs to. */
	readonly select: SelectValueView<T>;
	/** The field the select is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The platform's scheduler: a list emptied after it rendered items settles a microtask later. */
	readonly scheduler: Scheduler;
}

// One frozen empty selection, so an empty multiple value keeps its identity.
const EMPTY: readonly unknown[] = Object.freeze([]);

interface SelectionPhase {
	readonly index: number | null;
	readonly values: readonly unknown[];
}

function sameValues(a: readonly unknown[], b: readonly unknown[]): boolean {
	if (a.length !== b.length) {
		return false;
	}
	for (let index = 0; index < a.length; index += 1) {
		if (!Object.is(a[index], b[index])) {
			return false;
		}
	}
	return true;
}

/**
 * A select's value and its selection: the controllable value, which item is selected, how it is
 * submitted and how the field sees it. The selected index follows the value while the popup is
 * closed and the items while it is open, so toggling items of an open multiple select doesn't move
 * its highlight. A value no rendered item holds any more is reconciled with the items.
 */
export class SelectValueStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SelectValueStoreProps<T>;
	readonly #select: SelectValueView<T>;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	readonly #value: Controllable<unknown>;
	/** The value as the field sees it. */
	readonly link: FieldControlLink<T>;
	readonly #committed = new CommittedValue<SelectionPhase>({
		initial: { index: null, values: EMPTY },
	});
	readonly #initialValue: unknown;
	// The last list of values, kept while each new one is equal to it, so readers of `values` re-run
	// only on a real change.
	#lastValues: readonly unknown[] | null = null;
	// How many items the last settled render had (reconciling skips the first), and the pending
	// check of an emptied list.
	#rendered = 0;
	#cancelEmpty: (() => void) | null = null;
	#userChanges = $state(0);

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the value is a list of item values. */
	readonly multiple: boolean = $derived.by(() => this.#props().multiple ?? false);
	/** Whether an item value matches the selected value. */
	readonly isItemEqualToValue: ItemEqualityComparer = $derived.by(
		() => this.#props().isItemEqualToValue ?? defaultItemEquality,
	);
	/** The `itemToStringLabel` prop. */
	readonly itemToStringLabel: ToString = $derived.by(() => this.#props().itemToStringLabel);
	/** The `itemToStringValue` prop. */
	readonly itemToStringValue: ToString = $derived.by(() => this.#props().itemToStringValue);
	/** The `items` prop. */
	readonly items: SelectItems | undefined = $derived.by(() => this.#props().items);
	/** The value: the binding's, or the select's own while it is unset. */
	readonly current: unknown = $derived.by(() => this.#value.current);
	/** The registered items' values by index. */
	readonly values: readonly unknown[] = $derived.by(() => {
		const values = this.#select.collection.entries.map(
			(entry) => entry.registration.metadata?.value,
		);
		const last = this.#lastValues;
		if (last && sameValues(last, values)) {
			return last;
		}
		this.#lastValues = values;
		return values;
	});
	readonly #matchedIndex: number | null = $derived.by(() =>
		findSelectionIndex(this.values, this.current, this.isItemEqualToValue, this.multiple),
	);
	// A pure step from the committed phase: follow the value while closed, the items while open.
	// It returns the committed phase itself when nothing changed, so committing it is a fixed point.
	readonly #phase: SelectionPhase = $derived.by(() => {
		const committed = this.#committed.current;
		const values = this.values;
		if (this.#select.open && committed.values === values) {
			return committed;
		}
		const index = this.#matchedIndex;
		return committed.index === index && committed.values === values ? committed : { index, values };
	});
	/** The selected item's index (the first selected one in multiple mode), or `null`. */
	readonly selectedIndex: number | null = $derived(this.#phase.index);
	/** Whether something is selected: a value that doesn't serialize to `''`, or a non-empty list. */
	readonly hasSelectedValue: boolean = $derived.by(() => {
		const value = this.current;
		if (value == null) {
			return false;
		}
		if (this.multiple && Array.isArray(value)) {
			return value.length > 0;
		}
		return stringifyAsValue(value, this.itemToStringValue) !== "";
	});
	/** The hidden input's value: the serialized value; empty in multiple mode. */
	readonly serializedValue: string = $derived.by(() =>
		this.multiple ? "" : stringifyAsValue(this.current, this.itemToStringValue),
	);
	/** The hidden input's default, which a native form reset restores: the serialized `defaultValue`. */
	readonly serializedDefaultValue: string = $derived.by(() =>
		this.multiple
			? ""
			: stringifyAsValue(this.#props().defaultValue ?? null, this.itemToStringValue),
	);
	/** The serialized values a multiple select submits, one hidden input each. */
	readonly serializedValues: readonly string[] = $derived.by(() => {
		const value = this.current;
		if (!this.multiple || !Array.isArray(value)) {
			return EMPTY as readonly string[];
		}
		return value.map((item) => stringifyAsValue(item, this.itemToStringValue));
	});
	/** The value as a form reports it: serialized, a list of them in multiple mode. */
	readonly formValue: string | readonly string[] = $derived.by(() =>
		this.multiple && Array.isArray(this.current)
			? this.serializedValues
			: stringifyAsValue(this.current, this.itemToStringValue),
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => SelectValueStoreProps<T>, deps: SelectValueStoreDeps<T>) {
		this.#props = props;
		this.#select = deps.select;
		this.#scheduler = deps.scheduler;
		this.#value = new Controllable<unknown>({
			source: deps.value,
			default: () => {
				const { multiple, defaultValue } = props();
				return (multiple ?? false) ? (defaultValue ?? EMPTY) : (defaultValue ?? null);
			},
			name: "Select",
			state: "value",
		});
		this.#initialValue = untrack(() => this.#value.current);
		const select = deps.select;
		this.link = new FieldControlLink<T>(
			() => ({
				value: this.current,
				name: props().name,
				filled: this.hasSelectedValue,
				disabled: select.disabled,
				getFormValue: () => untrack(() => this.formValue),
				sameValue: (a, b) =>
					!isSelectedValueDirty(
						a,
						b,
						untrack(() => this.isItemEqualToValue),
					),
			}),
			{ field: deps.field },
		);
	}

	/** How many of the user's changes were accepted: the platform's input announces each one. */
	get userChanges(): number {
		return this.#userChanges;
	}

	/** Whether `itemValue` is selected: the value decides, not the selected index. */
	isSelected(itemValue: unknown): boolean {
		const value = this.current;
		const comparer = this.isItemEqualToValue;
		if (this.multiple) {
			return (
				Array.isArray(value) &&
				value.some((selected) => compareItemEquality(itemValue, selected, comparer))
			);
		}
		return compareItemEquality(itemValue, value, comparer);
	}

	/** The item value at `index`, as registered. */
	valueAt(index: number): unknown {
		return untrack(() => this.values[index]);
	}

	/** The value an item press asks for: toggled in multiple mode, else the item's value. */
	pressedValue(itemValue: unknown): unknown {
		return untrack(() => {
			if (!this.multiple) {
				return itemValue;
			}
			const value = this.current;
			const list = Array.isArray(value) ? value : [];
			return this.isSelected(itemValue)
				? removeItem(list, itemValue, this.isItemEqualToValue)
				: [...list, itemValue];
		});
	}

	// 4. Intents
	/**
	 * The user proposes `next`: `onValueChange` first, which may cancel; the value is stored unless
	 * it did, and counts as a user change. Returns whether it changed.
	 */
	setValue = (next: unknown, details: SelectRootChangeEventDetails<T>): boolean => {
		const changed = this.#propose(next, details);
		if (changed) {
			this.#userChanges += 1;
		}
		return changed;
	};

	/**
	 * The platform's input was set to `next` from outside (autofill, a script): proposed as
	 * {@link setValue} does, but the input already announced it, so it counts as no user change.
	 */
	inputValue = (next: unknown, details: SelectRootChangeEventDetails<T>): boolean =>
		this.#propose(next, details);

	#propose(next: unknown, details: SelectRootChangeEventDetails<T>): boolean {
		return untrack(() => this.#value.set(next, details, this.#props().onValueChange));
	}

	/**
	 * The platform's input was set to `text` from outside (autofill, a script): selects the item
	 * whose serialized value or label it names, else the item whose rendered label (`labelAt`)
	 * does, ignoring case. A multiple select ignores it (a single text never holds a list). Returns
	 * whether it matched and the value changed.
	 */
	autofill = (
		text: string,
		labelAt: (index: number) => string | null | undefined,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean =>
		untrack(() => {
			if (this.multiple) {
				return false;
			}
			const lower = text.toLowerCase();
			const values = this.values;
			let match = values.findIndex(
				(candidate) =>
					stringifyAsValue(candidate, this.itemToStringValue).toLowerCase() === lower ||
					stringifyAsLabel(candidate, this.itemToStringLabel).toLowerCase() === lower,
			);
			for (let index = 0; index < values.length && match === -1; index += 1) {
				if (labelAt(index)?.toLowerCase() === lower) {
					match = index;
				}
			}
			const value = match === -1 ? undefined : values[match];
			return value != null && this.inputValue(value, createChangeEventDetails(REASONS.none, event));
		});

	/**
	 * The registered items changed to `count`, after the first render that had items (the value
	 * may be about to match before then). A list emptied after it rendered items settles a
	 * microtask later, since one update can drop the old items before the new ones register.
	 * Returns whether the value was reconciled now.
	 */
	itemsRendered = (count: number, event: PlatformEvent<T, typeof REASONS.none>): boolean => {
		this.#cancelEmpty?.();
		this.#cancelEmpty = null;
		if (count === 0) {
			if (this.#rendered !== 0) {
				this.#cancelEmpty = this.#scheduler.microtask(() => {
					this.#cancelEmpty = null;
					if (untrack(() => this.#select.collection.size) === 0) {
						this.#rendered = 0;
						this.itemsChanged(this.#initialValue, event);
					}
				});
			}
			return false;
		}
		const firstRender = this.#rendered === 0;
		this.#rendered = count;
		if (firstRender) {
			return false;
		}
		this.itemsChanged(this.#initialValue, event);
		return true;
	};

	/**
	 * The rendered items changed: a value no item holds falls back to `initialValue` (while an
	 * item still holds it) or `null`; a multiple value drops the values no item holds.
	 */
	itemsChanged = (initialValue: unknown, event: PlatformEvent<T, typeof REASONS.none>): void => {
		untrack(() => {
			const values = this.values;
			const value = this.current;
			const comparer = this.isItemEqualToValue;
			const details = () =>
				createChangeEventDetails<typeof REASONS.none, {}, T>(REASONS.none, event);
			if (!this.multiple && value !== null && findItemIndex(values, value, comparer) === -1) {
				const hasInitial =
					initialValue != null && findItemIndex(values, initialValue, comparer) !== -1;
				this.#propose(hasInitial ? initialValue : null, details());
			}
			if (this.multiple && Array.isArray(value)) {
				const next = value.filter((item) => findItemIndex(values, item, comparer) !== -1);
				if (next.length !== value.length) {
					this.#propose(next, details());
				}
			}
		});
	};

	/**
	 * A form reset: back to `defaultValue` without `onValueChange`, since a reset is not a user
	 * change, and the field's validity goes back to neutral.
	 */
	reset = (): void => {
		this.#value.reset();
		this.link.reset();
	};

	// 5. Lifetime
	/**
	 * Development warnings, the selection commit and the field link. Called once by the select
	 * store's `connect()`.
	 */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		this.#committed.follow(() => this.#phase);
		// A pending check of an emptied list never outlives the select.
		$effect(() => () => {
			this.#cancelEmpty?.();
			this.#cancelEmpty = null;
		});
	}
}
