import { Controllable, type PlatformTypes } from "../../foundation/kernel/index.js";
import { MenuGroupStore } from "./menu-group-store.svelte.js";
import type {
	MenuRadioGroupState,
	MenuRootChangeEventDetails,
	MenuRadioGroupView,
	MenuRadioGroupStoreProps,
	MenuRadioGroupStoreDeps,
} from "./menu-types.js";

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
