// Opening a popup while its trigger has keyboard focus, and closing it when focus leaves: the
// decisions, read from the platform's focus record.

import {
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
	type Scheduler,
	FocusLeave,
	Timeout,
	type OpenChangeDetails,
} from "../kernel/index.js";
import type {
	FocusOpenView,
	FocusOpeningProps,
	FocusOpeningDeps,
	FocusOpenTarget,
	FocusEvent,
} from "./focus-types.js";

/**
 * A trigger's opening on focus: focus that should show the popup opens it (at once or after
 * `delay`), and focus leaving closes it unless it moved inside or to another trigger. A trigger
 * press or Escape blocks its reopening on focus until the pointer leaves or focus moves away; so
 * does leaving the window with the trigger focused while closed.
 */
export class FocusOpening<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FocusOpeningProps;
	readonly #popup: () => FocusOpenView<T>;

	// 2. Owned objects
	readonly #timeout: Timeout;
	readonly #handoverTimeout: Timeout;
	readonly #scheduler: Scheduler;
	readonly #leave: FocusLeave<T>;
	// The blur being decided: where focus may go without closing the popup.
	#isEnabledTrigger: (element: T["element"]) => boolean = () => false;
	#cancelFocusCheck: (() => void) | null = null;
	// Read when focus arrives and never rendered, so not reactive.
	#blocked = false;
	#blockedTrigger: T["element"] | null = null;

	/** `props` is read when focus arrives, so they may change freely. */
	constructor(props: () => FocusOpeningProps, deps: FocusOpeningDeps<T>) {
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
		this.#scheduler = current;
		this.#timeout = new Timeout(current);
		this.#leave = new FocusLeave<T>({
			get focus() {
				return deps.popup().platform.focus.record;
			},
			scheduler: current,
			// The window's blur leaves focus on the trigger: the popup stays.
			inside: (focus) => {
				const popup = this.#popup();
				return (
					focus.within(popup.positionerElement) ||
					focus.within(popup.anchorElement) ||
					(focus.element !== null && this.#isEnabledTrigger(focus.element))
				);
			},
		});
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
	 * The window lost focus. While the trigger has focus, returning to the page doesn't open a
	 * closed popup. The window's blur leaves focus on its element, so the record is current.
	 */
	windowBlurred = (): void => {
		const popup = this.#popup();
		if (!popup.open && popup.platform.focus.record.within(popup.anchorElement)) {
			this.#block(popup.anchorElement);
		}
	};

	/** The pointer left the trigger: a blocked trigger opens on focus again. */
	pointerLeft = (): void => {
		this.#reset();
	};

	/**
	 * Focus arrived on a trigger. Whether it shows as keyboard focus is read from the platform's
	 * focus record a microtask later: the platform writes it in the event's own task.
	 */
	focus = (event: FocusEvent<T>, target: FocusOpenTarget<T>): void => {
		if (this.#blocked) {
			if (this.#blockedTrigger === target.trigger) {
				return;
			}
			this.#reset();
		}
		this.#cancelFocusCheck?.();
		const record = this.#popup().platform.focus.record;
		this.#cancelFocusCheck = this.#scheduler.microtask(() => {
			this.#cancelFocusCheck = null;
			if (record.within(target.trigger)) {
				this.#focused(event, target, record.visible);
			}
		});
	};

	#focused(event: FocusEvent<T>, target: FocusOpenTarget<T>, visible: boolean): void {
		if (!visible) {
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
	}

	/**
	 * Focus left a trigger. Where it went is read from the platform's focus record once it settles,
	 * a task later: the popup closes unless focus is in the popup or the trigger (the window's blur
	 * leaves it on the trigger), or on another enabled trigger (`isEnabledTrigger`), whose focus
	 * decides.
	 */
	blur = (event: FocusEvent<T>, isEnabledTrigger: (element: T["element"]) => boolean): void => {
		this.#reset();
		this.#cancelFocusCheck?.();
		this.#cancelFocusCheck = null;
		this.#timeout.clear();
		this.#isEnabledTrigger = isEnabledTrigger;
		this.#leave.blurred(() => this.#change(false, event));
	};

	/** Drops a pending open or close (the trigger went away). */
	stop = (): void => {
		this.#cancelFocusCheck?.();
		this.#cancelFocusCheck = null;
		this.#leave.entered();
		this.#timeout.clear();
		this.#handoverTimeout.clear();
	};

	// 5. Lifetime
	/** Decides a blur's close once the focus record settles. Called once by the trigger. */
	connect(): void {
		this.#leave.connect();
	}
}
