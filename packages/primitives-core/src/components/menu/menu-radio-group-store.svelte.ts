import { type Bound, Controllable, type PlatformTypes } from "../../foundation/kernel/index.js";
import { type MenuGroupFilterPort, MenuGroupStore } from "./menu-group-store.svelte.js";
import type { MenuRadioGroupState, MenuRootChangeEventDetails } from "./menu-types.js";

/** A Menu.RadioGroup, as its radio items read it, whatever its value type. */
export interface MenuRadioGroupView<T extends PlatformTypes = PlatformTypes> {
	/** The selected value. */
	readonly value: unknown;
	/** Whether the whole group ignores user interaction. */
	readonly disabled: boolean;
	/** Selects the item value `value`; `false` when `onValueChange` canceled it. */
	select(value: unknown, details: MenuRootChangeEventDetails<T>): boolean;
}

/** The props of Menu.RadioGroup the store reads. */
export interface MenuRadioGroupStoreProps<T extends PlatformTypes, Value> {
	/** The value selected at first. */
	readonly defaultValue: Value | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: Value, details: MenuRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the whole group ignores user interaction. */
	readonly disabled: boolean;
}

/** What a radio group is given once, when it is built. */
export interface MenuRadioGroupStoreDeps<Value> {
	/** The `value` binding. */
	readonly value: Bound<Value | undefined>;
	/** The id of the label the group assumes before its Menu.GroupLabel claims one. */
	readonly labelId: string;
	/** The menu's filter; `null` in a plain menu. */
	readonly filter: MenuGroupFilterPort | null;
}

/** Menu.RadioGroup: the value its radio items select, and the group it is. */
export class MenuRadioGroupStore<
	T extends PlatformTypes = PlatformTypes,
	Value = unknown,
> implements MenuRadioGroupView<T> {
	// 1. Inputs
	readonly #props: () => MenuRadioGroupStoreProps<T, Value>;

	// 2. Owned objects
	/** The group it is: its label and its place in the filter. */
	readonly group: MenuGroupStore;
	readonly #value: Controllable<Value | undefined>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The selected value. */
	readonly value: Value | undefined = $derived.by(() => this.#value.current);
	/** Whether the whole group ignores user interaction. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled);
	/** The RadioGroup part's state. */
	readonly state: MenuRadioGroupState = $derived.by(() => ({ disabled: this.disabled }));

	/** Pure: builds its group and its value. */
	constructor(
		props: () => MenuRadioGroupStoreProps<T, Value>,
		deps: MenuRadioGroupStoreDeps<Value>,
	) {
		this.#props = props;
		this.group = new MenuGroupStore({ labelId: deps.labelId, filter: deps.filter });
		this.#value = new Controllable<Value | undefined>({
			source: deps.value,
			default: () => this.#props().defaultValue,
			name: "MenuRadioGroup",
			state: "value",
		});
	}

	// 4. Intents
	/** A radio item selects its value `next`; `false` when `onValueChange` canceled it. */
	select = (next: Value, details: MenuRootChangeEventDetails<T>): boolean =>
		this.#value.set(next, details, () => this.#props().onValueChange?.(next, details));

	// 5. Lifetime
	/** Follows the label's claims. */
	connect(): void {
		this.group.connect();
	}
}
