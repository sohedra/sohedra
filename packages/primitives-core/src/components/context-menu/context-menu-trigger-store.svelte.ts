import {
	type PlatformEvent,
	type PlatformTypes,
	type Point,
	REASONS,
	Timeout,
	type TreeService,
} from "../../foundation/kernel/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import { CONTEXT_MENU_LONG_PRESS_DELAY, ContextMenuLongPress } from "./context-menu-long-press.js";
import type {
	ContextMenuReleaseFacts,
	ContextMenuTriggerState,
	OpenDetails,
	ContextMenuTriggerMenuView,
	ContextMenuTriggerContextMenuView,
	ContextMenuTriggerStoreDeps,
} from "./context-menu-types.js";

/**
 * ContextMenu.Trigger: the right click and the touch long press that open the menu, and the
 * release that ends a right click. A release in the first moment after the opening belongs to the
 * opening gesture and changes nothing; a later one outside the menu tree cancels the opening.
 */
export class ContextMenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #menu: ContextMenuTriggerMenuView<T>;
	readonly #tree: TreeService<T>;
	readonly #contextMenu: ContextMenuTriggerContextMenuView;

	// 2. Owned objects
	/** The touch long press that opens the menu. */
	readonly longPress: ContextMenuLongPress;
	readonly #releaseTimeout: Timeout;
	#releaseAllowed = false;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The Trigger part's state. */
	readonly state: ContextMenuTriggerState = $derived.by(() => ({ open: this.#menu.popup.open }));

	/** Pure: reads no context. */
	constructor(deps: ContextMenuTriggerStoreDeps<T>) {
		this.#menu = deps.menu;
		this.#contextMenu = deps.contextMenu;
		this.#tree = deps.tree;
		this.longPress = new ContextMenuLongPress(deps.scheduler);
		this.#releaseTimeout = new Timeout(deps.scheduler);
	}

	// 4. Intents
	/**
	 * A right click at `point` opens the menu, and a release on an item may then pick it (macOS).
	 * Returns `false` when the menu is disabled: the click does nothing.
	 */
	rightClicked = (point: Point, details: OpenDetails<T>, source: OpenChangeFacts): boolean => {
		if (this.#menu.disabled) {
			return false;
		}
		this.#menu.pressGesture.allow();
		this.open(point, false, details, source);
		return true;
	};

	/**
	 * A touch started at `point` with `touches` fingers: a single finger starts a long press that
	 * calls `fire` with where it rests. A disabled menu cancels any pending one.
	 */
	touchStarted = (point: Point, touches: number, fire: (point: Point) => void): void => {
		if (this.#menu.disabled) {
			this.longPress.cancel();
			return;
		}
		this.#menu.pressGesture.reset();
		this.longPress.start(point, touches, fire);
	};

	/** The trigger opens the menu at `point`: a release now belongs to the opening gesture. */
	open = (point: Point, touch: boolean, details: OpenDetails<T>, source: OpenChangeFacts): void => {
		this.#contextMenu.openAt(point, touch);
		this.#releaseAllowed = false;
		this.#releaseTimeout.start(CONTEXT_MENU_LONG_PRESS_DELAY, () => {
			this.#releaseAllowed = true;
		});
		this.#menu.popup.setOpen(true, details, source);
	};

	/**
	 * The press that opened the menu ended, after any item saw it. Returns whether it canceled the
	 * opening: it came late, outside the positioner and the menu tree.
	 */
	released = (
		source: ContextMenuReleaseFacts<T>,
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
	): boolean => {
		this.#menu.pressGesture.reset();
		if (!this.#releaseAllowed) {
			return false;
		}
		this.#releaseTimeout.clear();
		this.#releaseAllowed = false;
		if (
			this.#tree.contains(this.#menu.popup.positionerElement, source.target) ||
			source.rootOwnerId === this.#menu.rootId
		) {
			return false;
		}
		this.#menu.closeTree(REASONS.cancelOpen, event);
		return true;
	};

	// 5. Lifetime
	/** Clears every pending timer when the trigger goes. */
	connect(): void {
		// Pending timers never outlive the trigger.
		$effect(() => () => {
			this.longPress.cancel();
			this.#releaseTimeout.clear();
		});
	}
}
