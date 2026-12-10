import { isClickLikeOpenEvent } from "../../foundation/hover/index.js";
import type { InteractionEventType, PlatformTypes } from "../../foundation/kernel/index.js";
import type { HighlightInput } from "../../foundation/list/index.js";
import {
	type MenuItemContextMenuPort,
	type MenuItemMenuPort,
	MenuItemStore,
} from "./menu-item-store.svelte.js";
import type { MenuSubmenuTriggerState } from "./menu-types.js";

/** The submenu a trigger opens, as the trigger reads it. Its names are the menu store's own. */
export interface MenuSubmenuTriggerSubmenuPort<T extends PlatformTypes> {
	readonly popup: {
		readonly open: boolean;
		readonly activeTriggerElement: T["element"] | null;
		readonly openEventType: InteractionEventType | undefined;
	};
	/** Whether the submenu ignores user interaction. */
	readonly disabled: boolean;
	/** Whether the submenu opens on hover now: not while one of its own submenus is open. */
	readonly hoverEnabled: boolean;
}

/** The menu a submenu trigger is an item of, as the trigger reads it. */
export interface MenuSubmenuTriggerParentPort<T extends PlatformTypes> extends MenuItemMenuPort<T> {
	/** Whether the pointer highlights the item it enters. */
	readonly highlightItemOnHover: boolean;
	/** Highlights the item at `index` (or none), moved by `input`. */
	highlight(index: number | null, input?: HighlightInput, event?: unknown): void;
}

/** The props of Menu.SubmenuTrigger the store reads. */
export interface MenuSubmenuTriggerStoreProps {
	/** Whether the trigger ignores user interaction (the submenu's and the parent's are added). */
	readonly disabled: boolean;
	/** Whether the pointer resting on the trigger opens the submenu. */
	readonly openOnHover: boolean;
}

/** What a submenu trigger is given once, when it is built. */
export interface MenuSubmenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The submenu it opens. */
	readonly submenu: MenuSubmenuTriggerSubmenuPort<T>;
	/** The menu whose list it is an item of. */
	readonly parent: MenuSubmenuTriggerParentPort<T>;
	/** The context menu around the menus; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuPort | null;
}

/**
 * Menu.SubmenuTrigger: an item of its parent menu that opens its submenu, by a press, a hover or
 * a key. A release on it never activates it.
 */
export class MenuSubmenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MenuSubmenuTriggerStoreProps;
	readonly #submenu: MenuSubmenuTriggerSubmenuPort<T>;
	readonly #parent: MenuSubmenuTriggerParentPort<T>;

	// 2. Owned objects
	/** The item it is in the parent menu. */
	readonly item: MenuItemStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the trigger ignores user interaction: its own, its submenu's or its parent's. */
	readonly disabled: boolean = $derived.by(() => this.item.disabled);
	/** Whether the pointer resting on the trigger opens the submenu now. */
	readonly hoverOpens: boolean = $derived.by(
		() => this.#submenu.hoverEnabled && this.#props().openOnHover && !this.disabled,
	);
	/**
	 * The trigger's tab stop: while its submenu is open or it is highlighted, unless the parent
	 * filters (its input holds real focus).
	 */
	readonly tabIndex: 0 | -1 = $derived.by(() =>
		this.#parent.filter === null && (this.#submenu.popup.open || this.item.highlighted) ? 0 : -1,
	);
	/** The SubmenuTrigger part's state. */
	readonly state: MenuSubmenuTriggerState = $derived.by(() => ({
		disabled: this.disabled,
		highlighted: this.item.highlighted,
		open: this.#submenu.popup.open,
	}));

	/** Pure: builds its item in the parent menu, which its submenu's `disabled` disables too. */
	constructor(props: () => MenuSubmenuTriggerStoreProps, deps: MenuSubmenuTriggerStoreDeps<T>) {
		this.#props = props;
		this.#submenu = deps.submenu;
		this.#parent = deps.parent;
		this.item = new MenuItemStore<T>(
			() => ({ disabled: props().disabled || deps.submenu.disabled, closeOnClick: false }),
			{ menu: deps.parent, contextMenu: deps.contextMenu, kind: "submenu-trigger" },
		);
	}

	/**
	 * Whether a press on the trigger `target` opens the submenu (else it closes it). A press opens
	 * a closed submenu and closes an open one, which lets TalkBack leave it; one that opens on hover
	 * keeps open a submenu a hover or focus opened.
	 */
	pressOpens(target: T["element"]): boolean {
		const popup = this.#submenu.popup;
		if (!popup.open || popup.activeTriggerElement !== target) {
			return true;
		}
		const openEventType = popup.openEventType;
		if (this.#props().openOnHover && openEventType !== undefined) {
			return !isClickLikeOpenEvent(openEventType, false);
		}
		return false;
	}

	// 4. Intents
	/**
	 * The pointer entered the trigger `target`: with hover highlighting, the parent's other submenus
	 * close and the trigger is highlighted, before its hover may open the submenu.
	 */
	entered = (target: T["element"], event: unknown): void => {
		if (this.#parent.highlightItemOnHover) {
			this.#parent.itemHovered(target);
			this.#parent.highlight(this.item.entry.index, "pointer", event);
		}
	};

	/** Focus left the trigger (into its submenu): the parent keeps no highlight on it. */
	blurred = (): void => {
		if (this.item.highlighted) {
			this.#parent.highlight(null);
		}
	};
}
