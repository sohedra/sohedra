import type { CollectionStore } from "../collection/index.js";
import { FieldControlLink, type FieldRootView } from "../form/index.js";
import {
	type Bound,
	Controllable,
	keepShallowEqual,
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
	type Scheduler,
	UserChanges,
} from "../kernel/index.js";
import {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	isSelectedValueDirty,
	type ItemEqualityComparer,
	matchItemText,
	removeItem,
	stringifyAsValue,
} from "./list-selection-rules.js";

type ToString = ((item: unknown) => string) | undefined;

/** Something a value change's details can cancel. */
interface Cancelable {
	readonly isCanceled: boolean;
}

/** The Root props a list's value reads. The `value` binding is one of the deps. */
export interface ListValueStoreProps<Details extends Cancelable> {
	/** The value the list starts with while `value` is unset. */
	readonly defaultValue: unknown;
	/** Called with a proposed value, before it is written; it may cancel the change. */
	readonly onValueChange: ((value: unknown, details: Details) => void) | undefined;
	/** The component's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** Whether the value is a list of the selected item values. */
	readonly multiple: boolean | undefined;
	/** Turns an item value into the label the component shows. */
	readonly itemToStringLabel: ToString;
	/** Turns an item value into the string a form submits. */
	readonly itemToStringValue: ToString;
	/** Whether an item value matches the selected value; `Object.is` when unset. */
	readonly isItemEqualToValue: ItemEqualityComparer | undefined;
}

/** What an item registers with the list's collection: at least its value. */
export interface ListValueItemMetadata {
	readonly value: unknown;
}

/** What the value reads of its component. The names are the component store's own. */
export interface ListValueView<T extends PlatformTypes> {
	readonly disabled: boolean;
	/** The items: how many, and each one's registered value. */
	readonly collection: Pick<CollectionStore<T, ListValueItemMetadata>, "size" | "entries">;
}

/** What the value is given once, by its component. */
export interface ListValueStoreDeps<T extends PlatformTypes, Details extends Cancelable> {
	/** The component's name, for its development warnings. */
	readonly name: string;
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The component it belongs to. */
	readonly list: ListValueView<T>;
	/** The field the component is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The platform's scheduler: a list emptied after it rendered items settles a microtask later. */
	readonly scheduler: Scheduler;
	/** The component's change details for a change no user made: autofill, the items changing. */
	readonly noneDetails: (event: PlatformEvent<T, typeof REASONS.none>) => Details;
	/**
	 * Whether any value but `null` and `undefined` is a selection (a combobox's `""` too). Unset, a
	 * single value is one when it serializes to text (a select's).
	 */
	readonly anyValueSelects?: boolean | undefined;
}

// One frozen empty selection, so an empty multiple value keeps its identity.
const EMPTY: readonly unknown[] = Object.freeze([]);

/**
 * The value of a list in a popup (Select, Combobox): the controllable value, single or multiple,
 * which items hold it, how it is submitted and how the field sees it. A value no rendered item
 * holds any more is reconciled with the items. Which item counts as selected while the popup is
 * open is each component's own.
 */
export class ListValueStore<
	T extends PlatformTypes = PlatformTypes,
	Details extends Cancelable = Cancelable,
> {
	// 1. Inputs
	readonly #props: () => ListValueStoreProps<Details>;
	readonly #list: ListValueView<T>;
	readonly #scheduler: Scheduler;
	readonly #noneDetails: (event: PlatformEvent<T, typeof REASONS.none>) => Details;
	readonly #anyValueSelects: boolean;

	// 2. Owned objects
	/** The user's accepted changes: the platform's input announces each one. */
	readonly userChanges = new UserChanges();
	readonly #value: Controllable<unknown>;
	/** The value as the field sees it. */
	readonly link: FieldControlLink<T>;
	readonly #initialValue: unknown;
	// How many items the last settled render had (reconciling skips the first), and the pending
	// check of an emptied list.
	#rendered = 0;
	#cancelEmpty: (() => void) | null = null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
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
	/** The value: the binding's, or the component's own while it is unset. */
	get current(): unknown {
		return this.#value.current;
	}
	/** The registered items' values by index; an equal list keeps the last one's identity. */
	readonly values: readonly unknown[] = $derived.by(
		keepShallowEqual(() =>
			this.#list.collection.entries.map((entry) => entry.registration.metadata?.value),
		),
	);
	/**
	 * Whether something is selected: a non-empty list, or a value (one that doesn't serialize to
	 * `''`, unless any value selects).
	 */
	readonly hasSelectedValue: boolean = $derived.by(() => {
		const value = this.current;
		if (value == null) {
			return false;
		}
		if (this.multiple && Array.isArray(value)) {
			return value.length > 0;
		}
		return this.#anyValueSelects || stringifyAsValue(value, this.itemToStringValue) !== "";
	});
	/** The hidden input's value: the serialized value; empty in multiple mode. */
	readonly serializedValue: string = $derived.by(() =>
		this.multiple ? "" : stringifyAsValue(this.current, this.itemToStringValue),
	);
	/** The hidden input's default, which a native form reset restores: `defaultValue` serialized. */
	readonly serializedDefaultValue: string = $derived.by(() =>
		this.multiple
			? ""
			: stringifyAsValue(this.#props().defaultValue ?? null, this.itemToStringValue),
	);
	/** The serialized values a multiple list submits, one hidden input each. */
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
	constructor(props: () => ListValueStoreProps<Details>, deps: ListValueStoreDeps<T, Details>) {
		this.#props = props;
		this.#list = deps.list;
		this.#scheduler = deps.scheduler;
		this.#noneDetails = deps.noneDetails;
		this.#anyValueSelects = deps.anyValueSelects ?? false;
		this.#value = new Controllable<unknown>({
			source: deps.value,
			default: () => {
				const { multiple, defaultValue } = props();
				return (multiple ?? false) ? (defaultValue ?? EMPTY) : (defaultValue ?? null);
			},
			name: deps.name,
			state: "value",
		});
		this.#initialValue = this.#value.current;
		const list = deps.list;
		this.link = new FieldControlLink<T>(
			() => ({
				value: this.current,
				name: props().name,
				filled: this.hasSelectedValue,
				disabled: list.disabled,
				getFormValue: () => this.formValue,
				sameValue: (a, b) => !isSelectedValueDirty(a, b, this.isItemEqualToValue),
			}),
			{ field: deps.field },
		);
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
		return this.values[index];
	}

	/** The value an item press asks for: toggled in multiple mode, else the item's value. */
	pressedValue(itemValue: unknown): unknown {
		if (!this.multiple) {
			return itemValue;
		}
		const value = this.current;
		const list = Array.isArray(value) ? value : [];
		return this.isSelected(itemValue)
			? removeItem(list, itemValue, this.isItemEqualToValue)
			: [...list, itemValue];
	}

	// 4. Intents
	/**
	 * The user proposes `next`: `onValueChange` first, which may cancel; the value is stored unless
	 * it did, and counts as a user change. Returns whether it changed.
	 */
	setValue = (next: unknown, details: Details): boolean => {
		const changed = this.#propose(next, details);
		if (changed) {
			this.userChanges.record();
		}
		return changed;
	};

	/**
	 * The platform's input was set to `next` from outside (autofill, a script): proposed as
	 * {@link setValue} does, but the input already announced it, so it counts as no user change.
	 */
	inputValue = (next: unknown, details: Details): boolean => this.#propose(next, details);

	#propose(next: unknown, details: Details): boolean {
		return this.#value.set(next, details, this.#props().onValueChange);
	}

	/**
	 * The platform's input was set to `text` from outside (autofill, a script): selects the item
	 * whose serialized value or label it names, else the item whose rendered label (`labelAt`)
	 * does, ignoring case. A multiple list ignores it (a single text never holds a list). Returns
	 * whether it matched and the value changed.
	 */
	autofill = (
		text: string,
		labelAt: (index: number) => string | null | undefined,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean => {
		if (this.multiple) {
			return false;
		}
		const values = this.values;
		const match = matchItemText(text, values, {
			itemToStringValue: this.itemToStringValue,
			itemToStringLabel: this.itemToStringLabel,
			labelAt,
		});
		const value = match === -1 ? undefined : values[match];
		return value != null && this.inputValue(value, this.#noneDetails(event));
	};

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
					if (this.#list.collection.size === 0) {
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
		const values = this.values;
		const value = this.current;
		const comparer = this.isItemEqualToValue;
		if (!this.multiple && value !== null && findItemIndex(values, value, comparer) === -1) {
			const hasInitial =
				initialValue != null && findItemIndex(values, initialValue, comparer) !== -1;
			this.#propose(hasInitial ? initialValue : null, this.#noneDetails(event));
		}
		if (this.multiple && Array.isArray(value)) {
			const next = value.filter((item) => findItemIndex(values, item, comparer) !== -1);
			if (next.length !== value.length) {
				this.#propose(next, this.#noneDetails(event));
			}
		}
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
	/** Development warnings and the field link. Called once by the component store's `connect()`. */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		// A pending check of an emptied list never outlives the component.
		$effect(() => () => {
			this.#cancelEmpty?.();
			this.#cancelEmpty = null;
		});
	}
}
