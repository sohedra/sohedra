import { CollectionItem } from "../../foundation/collection/index.js";
import type { PlatformEvent, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { ContextMenuItemReleaseFacts } from "../context-menu/index.js";
import type {
	MenuItemState,
	MenuLinkItemState,
	MenuItemMenuView,
	MenuItemContextMenuView,
	MenuItemStoreProps,
	MenuItemStoreDeps,
	MenuItemKind,
} from "./menu-types.js";

/**
 * One item of a menu (Menu.Item, Menu.LinkItem, and the item a checkbox item, a radio item or a
 * submenu trigger is): its place in the menu's list, whether it is disabled and highlighted, and
 * what a key, a press and a release on it do.
 */
export class MenuItemStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MenuItemStoreProps;
	readonly #menu: MenuItemMenuView<T>;
	readonly #contextMenu: MenuItemContextMenuView | null;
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

	/** A press activated the item: with `closeOnClick`, the menu tree closes. Refused while disabled. */
	pressed = (event: PlatformEvent<T, typeof REASONS.itemPress>): void => {
		if (!this.disabled && this.#props().closeOnClick) {
			this.#menu.closeTree("item-press", event);
		}
	};

	/**
	 * A press that began on a trigger was released on the item. Returns whether the platform
	 * focuses and clicks the item now: the press was held long enough, and in a context menu the
	 * release isn't the one that opened it.
	 */
	released = (release: ContextMenuItemReleaseFacts): boolean => {
		if (this.#contextMenu && !this.#contextMenu.itemReleased(release)) {
			return false;
		}
		return this.#menu.pressGesture.allowed && this.#kind !== "submenu-trigger";
	};
}
