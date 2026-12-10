import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { MenuCheckedItemView } from "./menu-checkbox-item-store.svelte.js";
import {
	type MenuItemContextMenuPort,
	type MenuItemMenuPort,
	MenuItemStore,
} from "./menu-item-store.svelte.js";
import type { MenuRadioGroupView } from "./menu-radio-group-store.svelte.js";
import type {
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuRootChangeEventDetails,
} from "./menu-types.js";

/** The props of Menu.RadioItem the store reads. */
export interface MenuRadioItemStoreProps {
	/** The value the item selects. */
	readonly value: unknown;
	/** Whether the item ignores user interaction (its group's and the menu's are added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
}

/** What a radio item is given once, when it is built. */
export interface MenuRadioItemStoreDeps<T extends PlatformTypes> {
	/** The menu the item is in. */
	readonly menu: MenuItemMenuPort<T>;
	/** The context menu around the menu; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuPort | null;
	/** The radio group the item is in. */
	readonly group: MenuRadioGroupView<T>;
}

/** Menu.RadioItem: a menu item that a press selects in its radio group. */
export class MenuRadioItemStore<
	T extends PlatformTypes = PlatformTypes,
> implements MenuCheckedItemView {
	// 1. Inputs
	readonly #props: () => MenuRadioItemStoreProps;
	readonly #group: MenuRadioGroupView<T>;

	// 2. Owned objects
	/** The item the radio item is: its place, highlight, press and release. */
	readonly item: MenuItemStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the item's value is the group's. */
	readonly checked: boolean = $derived.by(() => Object.is(this.#group.value, this.#props().value));
	/** The RadioItem part's state. */
	readonly state: MenuRadioItemState = $derived.by(() => ({
		...this.item.state,
		checked: this.checked,
	}));

	/** Pure: builds its item, which its group's `disabled` disables too. */
	constructor(props: () => MenuRadioItemStoreProps, deps: MenuRadioItemStoreDeps<T>) {
		this.#props = props;
		this.#group = deps.group;
		this.item = new MenuItemStore<T>(
			() => ({
				disabled: props().disabled || deps.group.disabled,
				closeOnClick: props().closeOnClick,
			}),
			{ menu: deps.menu, contextMenu: deps.contextMenu },
		);
	}

	/** The indicator's state, at its `transitionStatus`. */
	indicatorState(indicator: {
		readonly transitionStatus: MenuRadioItemIndicatorState["transitionStatus"];
	}): MenuRadioItemIndicatorState {
		return { ...this.state, transitionStatus: indicator.transitionStatus };
	}

	// 4. Intents
	/** A press selects the item's value; `false` when it is disabled or the group canceled it. */
	select = (details: MenuRootChangeEventDetails<T>): boolean => {
		if (this.item.disabled) {
			return false;
		}
		return this.#group.select(this.#props().value, details);
	};
}
