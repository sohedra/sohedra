// The trigger side of a popup's hover: entering, resting on and leaving a trigger opens or closes
// the popup. The platform forwards pointer events with what it measured; every decision is made
// here and in the popup side, on the timers and pointer state of the popup's `HoverOpening`.

import { flushSync } from "svelte";

import {
	createChangeEventDetails,
	type InteractionEventType,
	isMouseLikePointerType,
	type PlatformTypes,
	type PointerType,
	REASONS,
	type OpenChangeDetails,
	type Scheduler,
} from "../kernel/index.js";
import { getDelay, hasMovedEnough, isPinned, opensAtOnceOnEnter } from "./hover-rules.js";
import { SafePolygonSession } from "./hover-safe-polygon-session.js";
import { SafePolygon } from "./hover-safe-polygon.js";
import type {
	HoverEvent,
	HoverPopupView,
	TriggerHoverProps,
	HoverTriggerTarget,
	HoverTriggerLeave,
	TriggerHoverDeps,
} from "./hover-types.js";

/**
 * Commits a hover open change, then applies it at once unless the popup's hover is batched. An
 * open passes its event type, so a later press knows how the popup was opened, and what `source`
 * adds to it.
 */
export function changeOpen<T extends PlatformTypes>(
	popup: HoverPopupView<T>,
	open: boolean,
	event: HoverEvent<T>,
	trigger?: T["element"],
	eventType?: InteractionEventType,
	source?: object,
): void {
	popup.setOpen(
		open,
		createChangeEventDetails<typeof REASONS.triggerHover, {}, T>(
			REASONS.triggerHover,
			event,
			trigger,
		),
		{ ...source, eventType },
	);
	if (!popup.behavior.hover?.batched) {
		// Code later in this turn, and the animations it starts, see the new open state.
		flushSync();
	}
}

/**
 * The trigger side of a popup's hover: entering, resting on and leaving one trigger opens or
 * closes the popup. Its `popup` is a function because a trigger attached through a handle can be
 * given another popup.
 */
export class TriggerHover<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #popup: () => HoverPopupView<T>;
	readonly #props: () => TriggerHoverProps<T>;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	/** Whether the popup's last close was a hover close this trigger heard about. */
	#hoverCloseActive = false;

	/** `props` is read when a pointer event arrives, so they may change freely. */
	constructor(props: () => TriggerHoverProps<T>, deps: TriggerHoverDeps<T>) {
		this.#popup = deps.popup;
		this.#props = props;
		this.#scheduler = deps.scheduler;
	}

	// 4. Intents
	#closeWithDelay(popup: HoverPopupView<T>, event: HoverEvent<T>) {
		const shared = popup.hover;
		if (shared === null) {
			return;
		}
		const closeDelay = getDelay(this.#props().delay, "close", shared.pointerType);
		const close = () => {
			changeOpen(popup, false, event);
			popup.tree?.events.emit("popup.closed", event);
		};
		if (closeDelay) {
			shared.openChangeTimeout.start(closeDelay, close);
		} else {
			shared.openChangeTimeout.clear();
			close();
		}
	}

	#open(
		popup: HoverPopupView<T>,
		event: HoverEvent<T>,
		target: Omit<HoverTriggerTarget<T>, "withinAnchor">,
	) {
		const source = this.#props().openSource?.(event, target.trigger);
		changeOpen(popup, true, event, target.trigger, target.eventType, source);
	}

	#mayOpen(): boolean {
		return this.#props().shouldOpen?.() !== false;
	}

	/** The popup's open-change event: a close cancels pending delays and the safe polygon. */
	openChanged = (details: OpenChangeDetails<T>): void => {
		if (!this.#props().enabled) {
			return;
		}
		const shared = this.#popup().hover;
		if (shared === null) {
			return;
		}
		if (details.open) {
			this.#hoverCloseActive = false;
			return;
		}
		this.#hoverCloseActive = details.reason === REASONS.triggerHover;
		shared.clearCloseTracker();
		shared.cancelPendingOpen();
		shared.setMouseMoveBlocked(true);
	};

	/** A pointer entered or was pressed on the trigger. */
	pointerType = (type: PointerType): void => {
		if (this.#props().enabled) {
			this.#popup().hover?.setPointerType(type);
		}
	};

	/** The pointer entered the trigger. */
	enter = (event: HoverEvent<T>, target: HoverTriggerTarget<T>): void => {
		const popup = this.#popup();
		const shared = popup.hover;
		if (shared === null) {
			return;
		}
		const props = this.#props();
		shared.openChangeTimeout.clear();
		shared.setMouseMoveBlocked(false);
		if (props.mouseOnly && !isMouseLikePointerType(shared.pointerType)) {
			return;
		}
		const openDelay = getDelay(props.delay, "open", shared.pointerType);
		const isOpen = popup.open;
		const closingAfterHover =
			!isOpen && popup.transitionStatus === "ending" && this.#hoverCloseActive;
		const opens = !isOpen || target.overInactiveTrigger;

		if (
			opensAtOnceOnEnter(isOpen, closingAfterHover, target.overInactiveTrigger, target.withinAnchor)
		) {
			// A rest open still pending from another trigger would move the popup back to it: a
			// click-like open keeps it on leave.
			shared.cancelPendingOpen();
			if (this.#mayOpen()) {
				this.#open(popup, event, target);
			}
			return;
		}
		// With a rest-only delay, the pointer's rest on the trigger opens, not its entering.
		if (props.restMs > 0 && !openDelay) {
			return;
		}
		if (openDelay) {
			shared.openChangeTimeout.start(openDelay, () => {
				if (opens && this.#mayOpen()) {
					this.#open(popup, event, target);
				}
			});
		} else if (opens && this.#mayOpen()) {
			this.#open(popup, event, target);
		}
	};

	/**
	 * The pointer moved over the trigger by `movementX`/`movementY`: opens once it rests for
	 * `restMs`.
	 */
	move = (
		event: HoverEvent<T>,
		target: Omit<HoverTriggerTarget<T>, "withinAnchor">,
		movementX: number,
		movementY: number,
	): void => {
		const props = this.#props();
		if (!props.enabled) {
			return;
		}
		const popup = this.#popup();
		const shared = popup.hover;
		if (shared === null) {
			return;
		}
		const isOverInactive = target.overInactiveTrigger;
		const currentOpen = popup.open;
		if (props.mouseOnly && !isMouseLikePointerType(shared.pointerType)) {
			return;
		}
		if ((currentOpen && !isOverInactive) || props.restMs === 0) {
			return;
		}
		// A move that may not open (over a nested tooltip trigger) doesn't arm the rest timer: a
		// timer armed then would open later, even after the popup was opened another way.
		if (!this.#mayOpen()) {
			return;
		}
		if (!isOverInactive && shared.restTimeoutPending && !hasMovedEnough(movementX, movementY)) {
			return;
		}
		shared.restTimeout.clear();
		const openAfterRest = () => {
			shared.setRestTimeoutPending(false);
			// A pending hover open doesn't override a click-like open made meanwhile.
			if (isPinned(popup)) {
				return;
			}
			if (!shared.blockMouseMove && (!popup.open || isOverInactive) && this.#mayOpen()) {
				this.#open(popup, event, target);
			}
		};
		if (shared.pointerType === "touch" || (isOverInactive && currentOpen)) {
			openAfterRest();
		} else {
			shared.setRestTimeoutPending(true);
			shared.restTimeout.start(props.restMs, openAfterRest);
		}
	};

	/**
	 * The pointer left the trigger. Returns a safe-polygon session when the popup should stay open
	 * while the pointer travels to it: the platform then forwards its pointer moves to the session
	 * (with this leave first) and registers the listener with `HoverOpening.setCloseTracker`.
	 */
	leave = (
		event: HoverEvent<T>,
		leave: HoverTriggerLeave<T>,
	): SafePolygonSession<T> | undefined => {
		const popup = this.#popup();
		const shared = popup.hover;
		if (shared === null) {
			return undefined;
		}
		if (isPinned(popup)) {
			shared.clearPointerBlock();
			return undefined;
		}
		shared.clearCloseTracker();
		shared.restTimeout.clear();
		shared.setRestTimeoutPending(false);
		if (leave.intoEnabledTrigger) {
			return undefined;
		}
		const side = this.#props().safePolygon
			? (leave.side ?? popup.positionerClaim.current?.position.physicalSide)
			: undefined;
		if (side) {
			const polygon = new SafePolygon(side, leave.clientX, leave.clientY, this.#scheduler.now());
			const session = new SafePolygonSession<T>({
				polygon,
				popup,
				scheduler: this.#scheduler,
				close: () => {
					shared.clearPointerBlock();
					shared.clearCloseTracker();
					if (this.#props().enabled && !isPinned(popup) && leave.trigger === popup.anchorElement) {
						this.#closeWithDelay(popup, event);
					}
				},
			});
			if (!popup.open) {
				shared.openChangeTimeout.clear();
			}
			return session;
		}
		// A touch pointer that moved into the popup keeps it open.
		if (shared.pointerType !== "touch" || !leave.intoPopup) {
			this.#closeWithDelay(popup, event);
		}
		return undefined;
	};
}
