import { CollectionItem } from "../../foundation/collection/index.js";
import { type PlatformEvent, type PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import { menuTriggerRules } from "./menu-rules.js";
import type {
	MenuTriggerState,
	MenuTriggerMenuView,
	MenuTriggerMenubarView,
	MenuTriggerStoreProps,
	MenuTriggerStoreDeps,
	MenuPressRelease,
	MenuTriggerPressEvent,
	MenuTriggerRules,
} from "./menu-types.js";

/**
 * Menu.Trigger: whether it is disabled and opens on hover, which press acts, the release of a
 * press, and, in a menubar, its place in the menubar's roving tab stop.
 */
export class MenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MenuTriggerStoreProps;
	readonly #menu: () => MenuTriggerMenuView<T>;
	readonly #menubar: MenuTriggerMenubarView<T> | null;

	// 2. Owned objects
	/** The trigger's place in its menubar's roving tab stop; `null` outside a menubar. */
	readonly rovingEntry: CollectionItem<T, unknown> | null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** What the menubar the trigger sits in implies for it. */
	readonly rules: MenuTriggerRules = $derived.by(() => {
		const menubar = this.#menubar;
		return menuTriggerRules({
			menubar: menubar && { hasSubmenuOpen: menubar.hasSubmenuOpen, disabled: menubar.disabled },
		});
	});
	/** Whether the trigger ignores user interaction: its own, its menu's or its menubar's. */
	readonly disabled: boolean = $derived.by(() =>
		this.rules.disabled(this.#props().disabled, this.#menu().disabled),
	);
	/** Whether the menu is open and was opened by this trigger. */
	readonly openedByThis: boolean = $derived.by(() =>
		this.#menu().popup.activeTrigger.isOpenedBy(this.#props().id),
	);
	/** Whether the mounted menu is this trigger's. */
	readonly mountedByThis: boolean = $derived.by(() =>
		this.#menu().popup.activeTrigger.isMountedBy(this.#props().id),
	);
	/** Whether hovering the trigger opens the menu now. */
	readonly hoverOpens: boolean = $derived.by(() =>
		this.rules.hoverOpens(
			this.rules.openOnHover(this.#props().openOnHover),
			this.disabled,
			this.mountedByThis,
		),
	);
	/** How long the pointer rests before hovering opens: none in a menubar. */
	readonly restMs: number = $derived.by(() => this.rules.restMs(this.#props().delay));
	/** Whether focusing the trigger opens its menu: in a menubar with a menu open. */
	readonly focusOpens: boolean = $derived.by(() => this.rules.focusOpens(this.disabled));
	/**
	 * Whether a release ends a press with no press on the trigger: a hover opened the menu, and a
	 * release outside it cancels the opening.
	 */
	readonly awaitsRelease: boolean = $derived.by(
		() => this.openedByThis && this.#menu().popup.openChangeReason === REASONS.triggerHover,
	);
	/** The Trigger part's state. */
	readonly state: MenuTriggerState = $derived.by(() => ({
		disabled: this.disabled,
		open: this.openedByThis,
	}));

	/** Pure: in a menubar, takes its place in the menubar's roving tab stop. */
	constructor(props: () => MenuTriggerStoreProps, deps: MenuTriggerStoreDeps<T>) {
		this.#props = props;
		this.#menu = deps.menu;
		this.#menubar = deps.menubar;
		this.rovingEntry = deps.menubar
			? new CollectionItem<T, unknown>(() => ({ metadata: null }), {
					collection: deps.menubar.roving.collection,
				})
			: null;
	}

	/** The event a mouse press acts on now: a menubar's open trigger closes its menu on `click`. */
	pressEvent(): MenuTriggerPressEvent {
		return this.rules.pressEvent(this.openedByThis);
	}

	/** Whether the `click` that ends a press starting now is ignored (a menubar's). */
	ignoresClick(): boolean {
		return this.rules.ignoresClickAfterOpening(this.openedByThis);
	}

	/** The open state a press on the trigger `element` asks for: the current one while disabled. */
	pressOpen(element: T["element"] | null): boolean {
		const menu = this.#menu();
		if (this.disabled) {
			return menu.popup.open;
		}
		return menu.pressOpen(menu.popup.activeTriggerElement === element);
	}

	/** Whether the pointer over the trigger focuses it: in a menubar with hover highlighting. */
	hoverFocuses(): boolean {
		const entry = this.rovingEntry;
		return (
			this.#menubar !== null &&
			entry !== null &&
			this.#menubar.roving.highlightsOnHover(entry.index, this.disabled)
		);
	}

	// 4. Intents
	/** A pointer pressed the trigger. Returns whether its release is awaited (the menu was closed). */
	pressBegan = (): boolean => {
		const menu = this.#menu();
		return menu.pressGesture.press(menu.popup.open);
	};

	/**
	 * A press on the trigger ended, after any item saw it: one that ends outside the trigger and
	 * the menu tree cancels the opening.
	 */
	released = (
		release: MenuPressRelease,
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
	): void => {
		const menu = this.#menu();
		if (menu.pressGesture.release(release, menu.rootId)) {
			menu.closeTree(REASONS.cancelOpen, event);
		}
	};
}
