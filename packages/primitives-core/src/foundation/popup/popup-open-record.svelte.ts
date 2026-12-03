import type { AnyPlatformEvent, InteractionEventType, PlatformTypes } from "../kernel/index.js";
import type { PopupBehavior } from "./popup-behavior.js";
import { keepsOpenEvent, opensUnheard } from "./popup-rules.js";
import type { InstantType, InteractionType, TriggerChangeStep } from "./popup-types.js";

/** What a popup's open record is given once. */
export interface PopupOpenRecordDeps {
	/** The open value the popup starts with, which its store has heard of. */
	readonly heardOpen: boolean;
	/** Whether a close keeps the open method (`"kept"`), from the kind's row. */
	readonly openMethod: PopupBehavior["openMethod"];
}

/** An open change `onOpenChange` accepted, as the record keeps it. */
export interface PopupAcceptedChange {
	/** The value the change proposed. */
	readonly open: boolean;
	/** The change's reason. */
	readonly reason: string;
	/** Whether the close asked to wait for `unmount()` (`preventUnmountOnClose`). */
	readonly preventUnmount: boolean;
}

/** An accepted open change as it reaches the popup's interactions, for its open event. */
export interface PopupAnnouncedChange<T extends PlatformTypes = PlatformTypes> {
	/** The value the change proposed. */
	readonly open: boolean;
	/** Whether the popup was open before the change. */
	readonly wasOpen: boolean;
	/** Whether the change names another trigger than the active one. */
	readonly triggerChanged: boolean;
	/** The platform's event of the change. */
	readonly event: AnyPlatformEvent<T>;
	/** The event's type, in core's words. */
	readonly eventType: InteractionEventType | undefined;
}

/**
 * What a popup knows about its current or last opening: why it last changed, how and by which
 * event it opened, why it skips its transitions, whether a close waits for `unmount()`, and the
 * open value its store has heard of. `PopupStore` tells it each step of its pipeline; the record
 * decides what each step keeps and what it clears.
 */
export class PopupOpenRecord<T extends PlatformTypes = PlatformTypes> {
	readonly #keepsMethod: boolean;
	#reason: string | null = $state(null);
	#preventUnmount = $state(false);
	#method: InteractionType | null = $state(null);
	#instant: InstantType = $state();
	#openEvent: AnyPlatformEvent<T> | undefined = undefined;
	#openEventType: InteractionEventType | undefined = undefined;
	#heardOpen = $state(false);

	constructor(deps: PopupOpenRecordDeps) {
		this.#heardOpen = deps.heardOpen;
		this.#keepsMethod = deps.openMethod === "kept";
	}

	/** Why the popup last opened or closed. Written by each accepted change; cleared on unmount. */
	get reason(): string | null {
		return this.#reason;
	}

	/** Whether a close waits for `unmount()`. Set by a close; cleared by an opening and on unmount. */
	get preventsUnmount(): boolean {
		return this.#preventUnmount;
	}

	/**
	 * The input that opened the popup. Set by its trigger before it opens; cleared on close, unless
	 * the row keeps it.
	 */
	get method(): InteractionType | null {
		return this.#method;
	}

	/**
	 * Why the popup skips its transitions, as stored. Set by changes, parts and trigger moves;
	 * cleared by an opening the store had not heard of.
	 */
	get instant(): InstantType {
		return this.#instant;
	}

	/**
	 * The event that opened the popup. Set by an accepted opening that doesn't keep the one before;
	 * cleared on close.
	 */
	get openEvent(): AnyPlatformEvent<T> | undefined {
		return this.#openEvent;
	}

	/** {@link openEvent}'s type, in core's words. Set and cleared with it. */
	get openEventType(): InteractionEventType | undefined {
		return this.#openEventType;
	}

	/**
	 * The open value the store last heard of: committed by an accepted change, or seen by its watch
	 * on `open` after a change from outside. A close not heard of when the watch runs came from
	 * outside.
	 */
	get heardOpen(): boolean {
		return this.#heardOpen;
	}

	/** Records how the popup is being opened. */
	setMethod(method: InteractionType | null): void {
		this.#method = method;
	}

	/** Records why the popup skips its transitions. */
	setInstant(value: InstantType): void {
		this.#instant = value;
	}

	/**
	 * An accepted change reaches the interactions: an opening records its event, unless a click-like
	 * one opened the popup and this change keeps it open with the same trigger; a close forgets it.
	 */
	announce(change: PopupAnnouncedChange<T>): void {
		const { open, wasOpen, eventType, triggerChanged } = change;
		if (keepsOpenEvent(open, wasOpen, eventType, triggerChanged)) {
			return;
		}
		this.#openEvent = open ? change.event : undefined;
		this.#openEventType = open ? eventType : undefined;
	}

	/**
	 * The open popup's move to another trigger: its transitions run again while it moves, and skip
	 * once it finished (`trigger-change`); a close drops that type.
	 */
	triggerChanged(step: TriggerChangeStep): void {
		if (step === "began") {
			this.#instant = undefined;
		} else if (step === "finished") {
			this.#instant = "trigger-change";
		} else if (this.#instant === "trigger-change") {
			this.#instant = undefined;
		}
	}

	/** Forgets the event that opened the popup. */
	forgetOpenEvent(): void {
		this.#openEvent = undefined;
		this.#openEventType = undefined;
	}

	/** Records an accepted change: an opening starts a new cycle, a close may wait for `unmount()`. */
	accept(change: PopupAcceptedChange): void {
		if (change.open) {
			this.opened();
		} else if (change.preventUnmount) {
			this.#preventUnmount = true;
		}
		this.#reason = change.reason;
	}

	/**
	 * The store hears of the open value: an accepted change at once, one from outside in the watch
	 * on `open`. A new opening drops the stored instant type, so it never inherits an earlier one.
	 */
	hear(open: boolean): void {
		if (opensUnheard(open, this.#heardOpen)) {
			this.#instant = undefined;
		}
		this.#heardOpen = open;
	}

	/** The popup opened, however it changed: a close no longer waits for `unmount()`. */
	opened(): void {
		this.#preventUnmount = false;
	}

	/** The popup closed, however it changed: the open method goes, unless the row keeps it. */
	closed(): void {
		if (!this.#keepsMethod) {
			this.#method = null;
		}
	}

	/** The popup unmounted: the cycle's reason and its wait for `unmount()` end. */
	unmounted(): void {
		this.#reason = null;
		this.#preventUnmount = false;
	}
}
