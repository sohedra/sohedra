import { REASONS, type Scheduler, Timeout } from "../../foundation/kernel/index.js";
import { MENU_PATIENT_CLICK_THRESHOLD } from "./menu-rules.js";

/** How long after a focus open a touch `click` is taken as the same tap's delayed click. */
const TOUCH_CLICK_GUARD = 300;

/** How long after a context menu opens an outside press is ignored. */
const OUTSIDE_PRESS_GRACE = 500;

/**
 * The timed rules of a menu's open changes: a hover-opened menu stays open on a quick click
 * (`stickIfOpen`), a focus open ignores the delayed touch `click` of the same tap, and a context
 * menu not opened by a right click ignores outside presses for a moment, so the release that ends
 * the opening gesture doesn't close it. `MenuStore` owns one.
 */
export class MenuOpenTimers {
	readonly #stick: Timeout;
	readonly #touch: Timeout;
	readonly #grace: Timeout;
	readonly #graceAfterOpening: boolean;
	#stickIfOpen = false;
	#touchCloseAllowed = true;
	#graceOver: boolean;
	#rightClickOpen = false;

	/** `graceAfterOpening`: outside presses wait a moment after an opening (a context menu's). */
	constructor(scheduler: Scheduler, graceAfterOpening: boolean) {
		this.#stick = new Timeout(scheduler);
		this.#touch = new Timeout(scheduler);
		this.#grace = new Timeout(scheduler);
		this.#graceAfterOpening = graceAfterOpening;
		this.#graceOver = !graceAfterOpening;
	}

	/** Whether an outside press may close the menu now. */
	get outsidePressAllowed(): boolean {
		return this.#graceOver || this.#rightClickOpen;
	}

	/** Whether a trigger press keeps a hover-opened menu open. */
	get stickIfOpen(): boolean {
		return this.#stickIfOpen;
	}

	/** Whether a touch `click` may close the menu. */
	get touchCloseAllowed(): boolean {
		return this.#touchCloseAllowed;
	}

	/** An open change was accepted; `rightClick` when a right click opened a context menu. */
	accepted(next: boolean, reason: string | null, rightClick: boolean): void {
		this.#rightClickOpen = next && rightClick;
		this.#touch.clear();
		this.#touchCloseAllowed = !(next && reason === REASONS.triggerFocus);
		if (!this.#touchCloseAllowed) {
			this.#touch.start(TOUCH_CLICK_GUARD, () => {
				this.#touchCloseAllowed = true;
			});
		}
		if (next && reason === REASONS.triggerHover) {
			this.#stickIfOpen = true;
			this.#stick.start(MENU_PATIENT_CLICK_THRESHOLD, () => {
				this.#stickIfOpen = false;
			});
		} else if (!next) {
			this.#unstick();
		}
	}

	/** The menu opened or closed, also through a bound `open` that bypassed the open change. */
	openChanged(open: boolean): void {
		if (!open) {
			this.#rightClickOpen = false;
			this.#unstick();
		}
		if (!this.#graceAfterOpening) {
			return;
		}
		if (open) {
			this.#grace.start(OUTSIDE_PRESS_GRACE, () => {
				this.#graceOver = true;
			});
		} else {
			this.#grace.clear();
			this.#graceOver = false;
		}
	}

	/** Clears every pending timer: the menu goes. */
	stop(): void {
		this.#stick.clear();
		this.#touch.clear();
		this.#grace.clear();
	}

	#unstick(): void {
		this.#stick.clear();
		this.#stickIfOpen = false;
	}
}
