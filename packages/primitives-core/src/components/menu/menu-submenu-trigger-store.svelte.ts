import { isClickLikeOpenEvent } from "../../foundation/hover/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import { MenuItemStore } from "./menu-item-store.svelte.js";
import type {
	MenuSubmenuTriggerState,
	MenuSubmenuTriggerSubmenuView,
	MenuSubmenuTriggerParentView,
	MenuSubmenuTriggerStoreProps,
	MenuSubmenuTriggerStoreDeps,
} from "./menu-types.js";

/**
 * Menu.SubmenuTrigger: an item of its parent menu that opens its submenu, by a press, a hover or
 * a key, and closes it once the parent's query drops the trigger. A release on it never activates
 * it.
 */
export class MenuSubmenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MenuSubmenuTriggerStoreProps;
	readonly #submenu: MenuSubmenuTriggerSubmenuView<T>;
	readonly #parent: MenuSubmenuTriggerParentView<T>;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none>;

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
		this.#changeEvent = deps.changeEvent;
		this.item = new MenuItemStore<T>(
			() => ({ disabled: props().disabled || deps.submenu.disabled, closeOnClick: false }),
			{ menu: deps.parent, contextMenu: deps.contextMenu, kind: "submenu-trigger" },
		);
	}

	/**
	 * Whether a press on the trigger `target` opens the submenu (else it closes it). A press opens
	 * a closed submenu and closes an open one, which lets TalkBack leave it; one that opens on hover
	 * keeps open a submenu a hover or focus opened. `null` while disabled: the press changes nothing.
	 */
	pressOpens(target: T["element"]): boolean | null {
		const popup = this.#submenu.popup;
		if (this.disabled) {
			return null;
		}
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

	// 5. Lifetime
	/**
	 * Closes the submenu once the parent's query filters the trigger out, which would leave it open
	 * with no anchor. Called once by the trigger.
	 */
	connect(): void {
		// Follows whether the submenu is open while the parent's query leaves its trigger out.
		watch(
			() => !this.#props().matched && this.#submenu.popup.open,
			(orphaned) => {
				if (orphaned) {
					const details = createChangeEventDetails(REASONS.none, this.#changeEvent());
					this.#submenu.popup.setOpen(false, details);
				}
			},
		);
	}
}
