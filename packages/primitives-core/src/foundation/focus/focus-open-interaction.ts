// Opening a popup while its trigger has keyboard focus, and closing it when focus leaves: the
// decisions, given where focus came from and went. The platform forwards the trigger's focus and
// blur with what it measured.

import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	Timeout,
	type OpenChangeDetails,
} from "../kernel/index.js";
import type { FocusPopupView } from "./focus-types.js";

/** What opening on focus reads of the popup it opens and closes. */
export type FocusOpenView<T extends PlatformTypes = PlatformTypes> = Pick<
	FocusPopupView<T>,
	"open" | "anchorElement" | "platform" | "setOpen"
>;

/** A trigger's focus props. Read when focus arrives, so they may change freely. */
export interface FocusOpenInteractionProps {
	/** Waits this long after focus before opening, in ms. */
	readonly delay?: number | undefined;
}

/** What a trigger's focus opening is given once. */
export interface FocusOpenInteractionDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it opens and closes: a function, since a handle can give the trigger another. */
	readonly popup: () => FocusOpenView<T>;
}

/** What the platform knows about focus arriving on a trigger. */
export interface FocusOpenTarget<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element that received focus. */
	readonly trigger: T["element"];
	/**
	 * Whether the focus should show the popup: focus-visible (keyboard) focus, or on platforms that
	 * can't tell, a keyboard modality or a typeable target.
	 */
	readonly visible: boolean;
	/** Whether focus came from another enabled trigger of the popup. */
	readonly fromOtherTrigger: boolean;
}

/** Where focus went after leaving a trigger, measured once it settled. */
export interface FocusOpenBlur {
	/** Focus left the page (window blur) while the trigger kept focus. */
	readonly leftPage: boolean;
	/** Focus moved into the popup, the trigger or a focus guard bridging into the popup. */
	readonly inside: boolean;
	/** Focus moved to another enabled trigger, whose focus handles the open state. */
	readonly intoTrigger: boolean;
}

type FocusEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerFocus>;

/**
 * A trigger's opening on focus: focus that should show the popup opens it (at once or after
 * `delay`), and focus leaving closes it unless it moved inside or to another trigger. A trigger
 * press or Escape blocks its reopening on focus until the pointer leaves or focus moves away; so
 * does leaving the window with the trigger focused while closed.
 */
export class FocusOpenInteraction<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FocusOpenInteractionProps;
	readonly #popup: () => FocusOpenView<T>;

	// 2. Owned objects
	readonly #timeout: Timeout;
	readonly #handoverTimeout: Timeout;
	// Read when focus arrives and never rendered, so not reactive.
	#blocked = false;
	#blockedTrigger: T["element"] | null = null;

	/** `props` is read when focus arrives, so they may change freely. */
	constructor(props: () => FocusOpenInteractionProps, deps: FocusOpenInteractionDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		// A detached trigger's popup changes when a Root attaches: time comes from the current one.
		const scheduler = () => deps.popup().platform.scheduler;
		const current: Scheduler = {
			timeout: (callback, ms) => scheduler().timeout(callback, ms),
			frame: (callback) => scheduler().frame(callback),
			microtask: (callback) => scheduler().microtask(callback),
			now: () => scheduler().now(),
		};
		this.#timeout = new Timeout(current);
		this.#handoverTimeout = new Timeout(current);
	}

	#block(trigger: T["element"] | null): void {
		if (trigger) {
			this.#blocked = true;
			this.#blockedTrigger = trigger;
		}
	}

	#reset(): void {
		this.#handoverTimeout.clear();
		this.#blocked = false;
		this.#blockedTrigger = null;
	}

	#change(open: boolean, event: FocusEvent<T>, trigger?: T["element"]): void {
		this.#popup().setOpen(
			open,
			createChangeEventDetails<typeof REASONS.triggerFocus, {}, T>(
				REASONS.triggerFocus,
				event,
				trigger,
			),
		);
	}

	// 4. Intents
	/**
	 * The popup's open-change event: a press on the trigger or Escape blocks focus reopening it
	 * until the pointer leaves or focus moves away. A close that hands over to another popup (by
	 * list navigation, or because a sibling opened) blocks only the focus it returns to the trigger
	 * in the same task.
	 */
	openChanged = (details: OpenChangeDetails<T>): void => {
		const reason = details.reason;
		if (reason === REASONS.triggerPress || reason === REASONS.escapeKey) {
			this.#block(this.#popup().anchorElement);
		} else if (reason === REASONS.listNavigation || reason === REASONS.siblingOpen) {
			const trigger = this.#popup().anchorElement;
			this.#block(trigger);
			// After the close's focus return (microtasks of this task), focus opens it again.
			this.#handoverTimeout.start(0, () => {
				if (this.#blockedTrigger === trigger) {
					this.#reset();
				}
			});
		}
	};

	/**
	 * The window lost focus while the trigger had it: returning to the page doesn't open a closed
	 * popup.
	 */
	windowBlurred = (triggerFocused: boolean): void => {
		const popup = this.#popup();
		if (!popup.open && triggerFocused) {
			this.#block(popup.anchorElement);
		}
	};

	/** The pointer left the trigger: a blocked trigger opens on focus again. */
	pointerLeft = (): void => {
		this.#reset();
	};

	/** Focus arrived on a trigger. */
	focus = (event: FocusEvent<T>, target: FocusOpenTarget<T>): void => {
		if (this.#blocked) {
			if (this.#blockedTrigger === target.trigger) {
				return;
			}
			this.#reset();
		}
		if (!target.visible) {
			return;
		}
		const delay = this.#props().delay;
		if ((this.#popup().open && target.fromOtherTrigger) || !delay) {
			this.#change(true, event, target.trigger);
			return;
		}
		this.#timeout.start(delay, () => {
			if (!this.#blocked) {
				this.#change(true, event, target.trigger);
			}
		});
	};

	/**
	 * Focus left a trigger. Where it went is measured after the window's own blur (`measure`, in a
	 * task): the popup closes unless focus stays inside, moved to another trigger, or left the page.
	 */
	blur = (event: FocusEvent<T>, measure: () => FocusOpenBlur): void => {
		this.#reset();
		this.#timeout.start(0, () => {
			const where = measure();
			if (where.leftPage || where.inside || where.intoTrigger) {
				return;
			}
			this.#change(false, event);
		});
	};

	/** Drops a pending open or close (the trigger went away). */
	stop = (): void => {
		this.#timeout.clear();
		this.#handoverTimeout.clear();
	};
}
