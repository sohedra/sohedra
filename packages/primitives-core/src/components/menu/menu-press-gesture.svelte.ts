import { type Scheduler, Timeout } from "../../foundation/kernel/index.js";

/** A release this long after the press on the trigger may activate the item under it. */
export const MENU_PRESS_RELEASE_DELAY = 200;

/** What the platform knows about the release that ends a press on a trigger. */
export interface MenuPressRelease {
	/** Whether the release is on the trigger or in its menu's popup. */
	readonly insideTriggerOrPopup: boolean;
	/** Whether the release is within the trigger's bounds (a pointer released over its edge). */
	readonly withinTriggerBounds: boolean;
	/** The menu tree (`data-rootownerid`) of the popup the release is in, if any. */
	readonly rootOwnerId: string | null;
}

/**
 * The press-and-release gesture of a menu tree: a press on a closed menu's trigger held at least
 * {@link MENU_PRESS_RELEASE_DELAY} and released on an item activates it; released outside the
 * trigger and the menu tree, it cancels the opening. A menu, its submenus and a menubar's menus
 * share one.
 */
export class MenuPressGesture {
	// 2. Owned objects
	readonly #timeout: Timeout;
	#allowed = $state(false);

	// 3. State
	/** Whether a release on an item activates it. */
	get allowed(): boolean {
		return this.#allowed;
	}

	/** Pure: reads no context. */
	constructor(deps: { readonly scheduler: Scheduler }) {
		this.#timeout = new Timeout(deps.scheduler);
	}

	// 4. Intents
	/** A press on a trigger. Returns whether the gesture started (the menu was closed). */
	press = (open: boolean): boolean => {
		if (open) {
			return false;
		}
		this.#timeout.start(MENU_PRESS_RELEASE_DELAY, () => {
			this.#allowed = true;
		});
		return true;
	};

	/** A context menu opened under a held button: a release on an item may activate it at once. */
	allow = (): void => {
		this.#timeout.clear();
		this.#allowed = true;
	};

	/**
	 * The press ended (after any item saw it). Returns whether the release cancels the opening of
	 * the tree `rootId`.
	 */
	release = (source: MenuPressRelease, rootId: string): boolean => {
		this.reset();
		return (
			!source.insideTriggerOrPopup && !source.withinTriggerBounds && source.rootOwnerId !== rootId
		);
	};

	/** Ends the gesture: the menu closed, or another trigger owns it. */
	reset = (): void => {
		this.#timeout.clear();
		this.#allowed = false;
	};

	// 5. Lifetime
	/** Clears the pending gesture when its owner goes. Call once in the owner's `connect()`. */
	connect(): void {
		// Clears the gesture's timer when the owner goes.
		$effect(() => () => this.#timeout.clear());
	}
}
