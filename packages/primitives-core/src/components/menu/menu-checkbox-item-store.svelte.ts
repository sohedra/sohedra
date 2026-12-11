import { Controllable, type PlatformTypes } from "../../foundation/kernel/index.js";
import { MenuItemStore } from "./menu-item-store.svelte.js";
import type {
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuRootChangeEventDetails,
	MenuCheckedItemView,
	MenuCheckboxItemStoreProps,
	MenuCheckboxItemStoreDeps,
} from "./menu-types.js";

/** Menu.CheckboxItem: a menu item that a press ticks or unticks. */
export class MenuCheckboxItemStore<
	T extends PlatformTypes = PlatformTypes,
> implements MenuCheckedItemView {
	// 1. Inputs
	readonly #props: () => MenuCheckboxItemStoreProps<T>;

	// 2. Owned objects
	/** The item the checkbox item is: its place, highlight, press and release. */
	readonly item: MenuItemStore<T>;
	readonly #checked: Controllable<boolean>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the item is ticked. */
	readonly checked: boolean = $derived.by(() => this.#checked.current);
	/** The CheckboxItem part's state. */
	readonly state: MenuCheckboxItemState = $derived.by(() => ({
		...this.item.state,
		checked: this.checked,
	}));

	/** Pure: builds its item and its checked value. */
	constructor(props: () => MenuCheckboxItemStoreProps<T>, deps: MenuCheckboxItemStoreDeps<T>) {
		this.#props = props;
		this.item = new MenuItemStore<T>(props, { menu: deps.menu, contextMenu: deps.contextMenu });
		this.#checked = new Controllable<boolean>({
			source: deps.checked,
			default: () => this.#props().defaultChecked ?? false,
			name: "MenuCheckboxItem",
			state: "checked",
		});
	}

	/** The indicator's state, at its `transitionStatus`. */
	indicatorState(indicator: {
		readonly transitionStatus: MenuCheckboxItemIndicatorState["transitionStatus"];
	}): MenuCheckboxItemIndicatorState {
		return { ...this.state, transitionStatus: indicator.transitionStatus };
	}

	// 4. Intents
	/** A press toggles the item; `false` when it is disabled or `onCheckedChange` canceled it. */
	toggle = (details: MenuRootChangeEventDetails<T>): boolean => {
		if (this.item.disabled) {
			return false;
		}
		return this.#checked.set(!this.checked, details, this.#props().onCheckedChange);
	};
}
