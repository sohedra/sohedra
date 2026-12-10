import {
	type PlatformEvent,
	type PlatformTypes,
	type Point,
	REASONS,
	type Scheduler,
	Timeout,
	type TreeService,
} from "../../foundation/kernel/index.js";
import type { OpenChangeSource } from "../../foundation/popup-base/index.js";
import type { MenuRootChangeEventDetails } from "../menu/index.js";
import { CONTEXT_MENU_LONG_PRESS_DELAY, ContextMenuLongPress } from "./context-menu-long-press.js";
import type { ContextMenuReleaseSource, ContextMenuTriggerState } from "./context-menu-types.js";

/** The details of an opening by the trigger, before the menu adds its own. */
type OpenDetails<T extends PlatformTypes> = Omit<
	MenuRootChangeEventDetails<T>,
	"preventUnmountOnClose"
>;

/** The menu a ContextMenu.Trigger opens, as the trigger reads it. Its names are the menu store's. */
export interface ContextMenuTriggerMenuPort<T extends PlatformTypes> {
	readonly popup: {
		readonly open: boolean;
		readonly positionerElement: T["element"] | null;
		setOpen(open: boolean, details: OpenDetails<T>, source?: OpenChangeSource): boolean;
	};
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** The root menu's id, which every popup of the tree is marked with. */
	readonly rootId: string;
	/** The press-and-release gesture of the menu tree. */
	readonly pressGesture: { allow(): void; reset(): void };
	/** A canceled opening closes every open menu of the tree. */
	closeTree(
		reason: typeof REASONS.cancelOpen,
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
	): void;
}

/** The context menu around a ContextMenu.Trigger, as the trigger reads it. */
export interface ContextMenuTriggerContextMenuPort {
	/** The menu opens at `point`, by a touch's long press or a right click. */
	openAt(point: Point, touch: boolean): void;
}

/** What a ContextMenu.Trigger is given once, when it is built. */
export interface ContextMenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The menu it opens. */
	readonly menu: ContextMenuTriggerMenuPort<T>;
	/** The context menu it belongs to. */
	readonly contextMenu: ContextMenuTriggerContextMenuPort;
	/** The platform's timers. */
	readonly scheduler: Scheduler;
	/** The platform's tree, to tell where the release landed. */
	readonly tree: TreeService<T>;
}

/**
 * ContextMenu.Trigger: the right click and the touch long press that open the menu, and the
 * release that ends a right click. A release in the first moment after the opening belongs to the
 * opening gesture and changes nothing; a later one outside the menu tree cancels the opening.
 */
export class ContextMenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #menu: ContextMenuTriggerMenuPort<T>;
	readonly #tree: TreeService<T>;
	readonly #contextMenu: ContextMenuTriggerContextMenuPort;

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
	rightClicked = (point: Point, details: OpenDetails<T>, source: OpenChangeSource): boolean => {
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
	open = (
		point: Point,
		touch: boolean,
		details: OpenDetails<T>,
		source: OpenChangeSource,
	): void => {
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
		source: ContextMenuReleaseSource<T>,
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
