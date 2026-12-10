import { type Bound, Controllable, type PlatformTypes } from "../../foundation/kernel/index.js";
import {
	type MenuItemContextMenuPort,
	type MenuItemMenuPort,
	MenuItemStore,
} from "./menu-item-store.svelte.js";
import type {
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuRootChangeEventDetails,
} from "./menu-types.js";

/** A checkbox or radio item, as its indicator reads it. */
export interface MenuCheckedItemView {
	/** Whether the item is ticked: the indicator shows while it is. */
	readonly checked: boolean;
	/** The indicator's state, at its `transitionStatus`. */
	indicatorState(indicator: {
		readonly transitionStatus: MenuCheckboxItemIndicatorState["transitionStatus"];
	}): MenuCheckboxItemIndicatorState;
}

/** The props of Menu.CheckboxItem the store reads. */
export interface MenuCheckboxItemStoreProps<T extends PlatformTypes> {
	/** Whether the item ignores user interaction (the menu's is added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
	/** Whether the item is initially ticked. */
	readonly defaultChecked: boolean | undefined;
	/** Called with a proposed checked state, before it is written. */
	readonly onCheckedChange:
		| ((checked: boolean, details: MenuRootChangeEventDetails<T>) => void)
		| undefined;
}

/** What a checkbox item is given once, when it is built. */
export interface MenuCheckboxItemStoreDeps<T extends PlatformTypes> {
	/** The `checked` binding. */
	readonly checked: Bound<boolean | undefined>;
	/** The menu the item is in. */
	readonly menu: MenuItemMenuPort<T>;
	/** The context menu around the menu; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuPort | null;
}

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
