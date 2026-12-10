import type { PlatformTypes, Point } from "../../foundation/kernel/index.js";
import type { ContextMenuRootView } from "../menu/index.js";
import type { ContextMenuAnchorRect, ContextMenuItemReleaseSource } from "./context-menu-types.js";

/** The size of the anchor a long press opens at: a fingertip, not a point. */
const TOUCH_ANCHOR_SIZE = 10;

/** How far a release from the point the menu opened at still counts as the same gesture. */
const SAME_POINT_TOLERANCE = 1;

const INITIAL_ANCHOR: ContextMenuAnchorRect = {
	x: 0,
	y: 0,
	width: 0,
	height: 0,
};

/**
 * A context menu's state, shared by its trigger, its menu's positioner, backdrops and items through
 * the web's `ContextMenuRootContext`: the point the menu opened at (the positioner's anchor), the
 * point a release on an item is compared with, and the backdrops a right click must not open the
 * native menu on. ContextMenu.Root builds it; it takes nothing.
 */
export class ContextMenuStore<
	T extends PlatformTypes = PlatformTypes,
> implements ContextMenuRootView<T> {
	// 2. Owned objects
	#anchor: ContextMenuAnchorRect = $state.raw(INITIAL_ANCHOR);
	#rightClickOpen = false;
	// Bookkeeping nothing renders.
	#openPoint: Point | null = null;
	#internalBackdrop: T["element"] | null = null;
	#backdrop: T["element"] | null = null;

	// 3. State
	/** The rectangle the menu is positioned against: where it was opened. */
	get anchor(): ContextMenuAnchorRect {
		return this.#anchor;
	}

	/** Whether a right click (not a long press) opened the menu last. */
	get rightClickOpen(): boolean {
		return this.#rightClickOpen;
	}

	/** The menu positioner's internal backdrop element, if rendered. */
	get internalBackdrop(): T["element"] | null {
		return this.#internalBackdrop;
	}

	/** The Backdrop part's element, if rendered. */
	get backdrop(): T["element"] | null {
		return this.#backdrop;
	}

	// 4. Intents
	/** The menu is opening at `point`; a touch anchors to a fingertip-sized square. */
	openAt = (point: Point, touch: boolean): void => {
		this.#openPoint = point;
		this.#rightClickOpen = !touch;
		const size = touch ? TOUCH_ANCHOR_SIZE : 0;
		this.#anchor = { x: point.x, y: point.y, width: size, height: size };
	};

	/**
	 * A mouse release on an item; returns whether it may activate it. The release where the menu
	 * opened belongs to the opening gesture; only a right-button release on macOS activates. Only
	 * the first release is compared with the opening point.
	 */
	itemReleased = (release: ContextMenuItemReleaseSource): boolean => {
		const point = this.#openPoint;
		this.#openPoint = null;
		if (
			point &&
			Math.abs(release.x - point.x) <= SAME_POINT_TOLERANCE &&
			Math.abs(release.y - point.y) <= SAME_POINT_TOLERANCE
		) {
			return false;
		}
		return release.mac && release.button === 2;
	};

	/** The menu positioner's internal backdrop, or `null` once it is gone. */
	setInternalBackdrop = (element: T["element"] | null): void => {
		this.#internalBackdrop = element;
	};

	/** The Backdrop part's element, or `null` once it is gone. */
	setBackdrop = (element: T["element"] | null): void => {
		this.#backdrop = element;
	};
}
