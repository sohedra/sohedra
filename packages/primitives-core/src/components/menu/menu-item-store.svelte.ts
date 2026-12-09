import { CollectionItem, type CollectionStore } from "../../foundation/collection/index.js";
import type { PlatformEvent, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { ContextMenuItemReleaseSource } from "../context-menu/index.js";
import type { MenuItemState, MenuLinkItemState } from "./menu-types.js";

/** The menu an item sits in, as the item reads it. Its names are the menu store's own. */
export interface MenuItemMenuPort<T extends PlatformTypes> {
	/** The menu's items in document order, which the item joins. */
	readonly collection: CollectionStore<T>;
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** Whether a typeahead session is in progress (Space then types instead of pressing). */
	readonly typing: boolean;
	/** Whether the menu filters: its input holds real focus, so no item is a tab stop. */
	readonly filter: object | null;
	/** The press-and-release gesture: whether a release on an item activates it. */
	readonly pressGesture: { readonly allowed: boolean };
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** The pointer moved over the item `target`: the menu's other submenus close. */
	itemHovered(target: T["element"] | null): void;
	/** An item press closes every open menu of the tree. */
	closeTree(
		reason: typeof REASONS.itemPress,
		event: PlatformEvent<T, typeof REASONS.itemPress>,
	): void;
}

/** The context menu an item sits in, as the item reads it. */
export interface MenuItemContextMenuPort {
	/** A mouse release on an item; returns whether it may activate it. */
	itemReleased(release: ContextMenuItemReleaseSource): boolean;
}

/** The props of an item the store reads. */
export interface MenuItemStoreProps {
	/** Whether the item ignores user interaction (its parents' are added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
}

/** What an item is given once, when it is built. */
export interface MenuItemStoreDeps<T extends PlatformTypes> {
	/** The menu the item is in. */
	readonly menu: MenuItemMenuPort<T>;
	/** The context menu around the menu, whose opening release has its own rules; `null` outside. */
	readonly contextMenu: MenuItemContextMenuPort | null;
	/**
	 * What the item is: a link is never disabled, and a release never activates a submenu trigger,
	 * which opens its submenu instead. @default "item"
	 */
	readonly kind?: MenuItemKind | undefined;
}

/** What a menu item is: a plain, checkbox or radio item, a link, or a submenu trigger. */
export type MenuItemKind = "item" | "link" | "submenu-trigger";

/**
 * One item of a menu (Menu.Item, Menu.LinkItem, and the item a checkbox item, a radio item or a
 * submenu trigger is): its place in the menu's list, whether it is disabled and highlighted, and
 * what a key, a press and a release on it do.
 */
export class MenuItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MenuItemStoreProps;
	readonly #menu: MenuItemMenuPort<T>;
	readonly #contextMenu: MenuItemContextMenuPort | null;
	readonly #kind: MenuItemKind;

	// 2. Owned objects
	/** The item's place in the menu's collection. */
	readonly entry: CollectionItem<T, unknown>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the item ignores user interaction: its own prop, or its menu's; a link never does. */
	readonly disabled: boolean = $derived.by(
		() => this.#kind !== "link" && (this.#props().disabled || this.#menu.disabled),
	);
	/** Whether the item is highlighted. */
	readonly highlighted: boolean = $derived.by(() => this.#menu.isActive(this.entry.index));
	/**
	 * The item's tab stop: only the highlighted item, and none under a filter, whose input holds
	 * real focus. `-1` rather than none, which would leave links and buttons in the tab order.
	 */
	readonly tabIndex: 0 | -1 = $derived.by(() =>
		this.#menu.filter === null && this.highlighted ? 0 : -1,
	);
	/** The Item part's state. */
	readonly state: MenuItemState = $derived.by(() => ({
		disabled: this.disabled,
		highlighted: this.highlighted,
	}));
	/** The LinkItem part's state: a link is never disabled. */
	readonly linkState: MenuLinkItemState = $derived.by(() => ({ highlighted: this.highlighted }));

	/** Pure: takes the item's place in render order from its menu's collection. */
	constructor(props: () => MenuItemStoreProps, deps: MenuItemStoreDeps<T>) {
		this.#props = props;
		this.#menu = deps.menu;
		this.#contextMenu = deps.contextMenu;
		this.#kind = deps.kind ?? "item";
		this.entry = new CollectionItem<T, unknown>(() => ({ metadata: null }), {
			collection: deps.menu.collection,
		});
	}

	// 4. Intents
	/** A key went down on the item. Returns whether it is a Space typed into a typeahead session. */
	keyDown = (key: string): boolean => key === " " && this.#menu.typing;

	/** The pointer moved over the item (`target`): the menu's other submenus close. */
	hovered = (target: T["element"] | null): void => {
		this.#menu.itemHovered(target);
	};

	/** A press activated the item: with `closeOnClick`, the menu tree closes. */
	pressed = (event: PlatformEvent<T, typeof REASONS.itemPress>): void => {
		if (this.#props().closeOnClick) {
			this.#menu.closeTree("item-press", event);
		}
	};

	/**
	 * A press that began on a trigger was released on the item. Returns whether the platform
	 * focuses and clicks the item now: the press was held long enough, and in a context menu the
	 * release isn't the one that opened it.
	 */
	released = (release: ContextMenuItemReleaseSource): boolean => {
		if (this.#contextMenu && !this.#contextMenu.itemReleased(release)) {
			return false;
		}
		return this.#menu.pressGesture.allowed && this.#kind !== "submenu-trigger";
	};
}
