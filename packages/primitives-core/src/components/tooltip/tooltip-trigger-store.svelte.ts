import { flushSync } from "svelte";

import {
	createChangeEventDetails,
	isMouseLikePointerType,
	type PlatformTypes,
	type PointerType,
	REASONS,
	Timeout,
} from "../../foundation/kernel/index.js";
import type { TooltipDelayGroup } from "./tooltip-delay-group.js";
import type {
	TooltipTriggerState,
	TooltipTriggerStoreProps,
	TooltipTriggerStoreDeps,
	TooltipTriggerOver,
	HoverEvent,
	PressEvent,
	TooltipDelayGroupMember,
} from "./tooltip-types.js";

/**
 * One tooltip trigger's state its Root doesn't hold: a tooltip trigger nested in it under the
 * pointer, which closes a hover-opened tooltip and vetoes hover opening it, the reopen once the
 * pointer comes back, and a press cancelling a pending open.
 */
export class TooltipTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TooltipTriggerStoreProps<T>;
	readonly #group: TooltipDelayGroup;

	// 2. Owned objects
	readonly #reopenTimeout: Timeout;
	// Read when input arrives and never rendered, so not reactive: a nested trigger under the
	// pointer, and the pointer's type (cleared when it leaves, unlike the hover's own).
	#overNestedTrigger = false;
	#pointerType: PointerType = "";

	// 3. State. `$derived.by` because `#props` is set in the constructor.
	/**
	 * Whether the trigger is disabled: its own `disabled` or its tooltip's. A disabled tooltip never
	 * opens, so a trigger that opened it would only report an opening and its undoing.
	 */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.#props().tooltip.disabled,
	);
	/** The Trigger part's state. */
	readonly state: TooltipTriggerState = $derived.by(() => {
		const { tooltip, id } = this.#props();
		return { open: tooltip.popup.activeTrigger.isOpenedBy(id) };
	});

	/** `props` is read inside the state and when input arrives. */
	constructor(props: () => TooltipTriggerStoreProps<T>, deps: TooltipTriggerStoreDeps) {
		this.#props = props;
		this.#group = deps.group;
		this.#reopenTimeout = new Timeout(deps.scheduler);
	}

	/** Whether hovering may open the tooltip now: not while a nested trigger is under the pointer. */
	get mayOpenOnHover(): boolean {
		return !this.#overNestedTrigger;
	}

	// 4. Intents
	/**
	 * The pointer moved over the trigger or something inside it. Over a nested trigger, a
	 * hover-opened tooltip closes (focus and press openings stay) and nothing pending opens it;
	 * back from one onto the trigger's own area, which fires no enter, it opens again.
	 */
	over = (event: HoverEvent<T>, over: TooltipTriggerOver<T>): void => {
		const { tooltip, openDelay } = this.#props();
		const wasOverNestedTrigger = this.#overNestedTrigger;
		this.#overNestedTrigger = over.overNestedTrigger;
		if (over.overNestedTrigger) {
			tooltip.popup.hover?.cancelPendingOpen();
			this.#reopenTimeout.clear();
			if (tooltip.isHoverOpen) {
				tooltip.popup.setOpen(false, createChangeEventDetails(REASONS.triggerHover, event));
				// Running animations read the closed state before the next pointer event arrives.
				flushSync();
			}
			return;
		}
		const trigger = over.trigger;
		if (
			!wasOverNestedTrigger ||
			!over.insideTrigger ||
			this.disabled ||
			tooltip.popup.open ||
			!trigger ||
			!isMouseLikePointerType(this.#pointerType)
		) {
			return;
		}
		const reopen = () => {
			const current = this.#props();
			if (!this.#overNestedTrigger && !this.disabled && !current.tooltip.popup.open) {
				current.tooltip.popup.setOpen(
					true,
					createChangeEventDetails(REASONS.triggerHover, event, trigger),
					{ eventType: "mousemove" },
				);
				// Running animations read the open state before the next pointer event arrives.
				flushSync();
			}
		};
		if (openDelay === 0) {
			this.#reopenTimeout.clear();
			reopen();
		} else {
			this.#reopenTimeout.start(openDelay, reopen);
		}
	};

	/** The pointer left the trigger: it is over no nested trigger, and its type is forgotten. */
	leave = (): void => {
		this.#overNestedTrigger = false;
		this.#reopenTimeout.clear();
		this.#pointerType = "";
	};

	/** A pointer entered the trigger. */
	pointerEnter = (type: PointerType): void => {
		this.#pointerType = type;
	};

	/**
	 * A pointer went down on the trigger: the tooltip takes this trigger's `closeOnClick`, and a
	 * pending hover or focus open is cancelled.
	 */
	pointerDown = (event: PressEvent<T>, type: PointerType): void => {
		this.#pointerType = type;
		this.#props().tooltip.setCloseOnClick(this.#props().closeOnClick);
		this.click(event);
	};

	/** A press on the trigger with `closeOnClick` cancels a pending hover or focus open. */
	click = (event: PressEvent<T>): void => {
		const { tooltip, closeOnClick } = this.#props();
		if (closeOnClick && !tooltip.popup.open) {
			tooltip.cancelPendingOpen(event);
		}
	};

	// 5. Lifetime
	/**
	 * Starts the store's effects and takes part in the delay group while connected. Call once,
	 * while the Trigger initialises.
	 */
	connect(): void {
		// The pending reopen never outlives the trigger.
		$effect(() => this.#reopenTimeout.clear);
		const props = this.#props;
		const trigger = () => this;
		const member: TooltipDelayGroupMember = {
			get id() {
				return props().tooltip.popup.defaultPopupId;
			},
			get open() {
				return trigger().state.open;
			},
			get popupOpen() {
				return props().tooltip.popup.open;
			},
			setInstantPhase: (value) => props().tooltip.setInstantPhase(value),
			capture() {
				const current = props().tooltip;
				return {
					setInstantPhase: current.setInstantPhase,
					closeForSibling: current.closeForSibling,
				};
			},
		};
		const release = this.#group.register(member);
		// The delay group keeps the trigger while it is mounted.
		$effect(() => release);
	}
}
