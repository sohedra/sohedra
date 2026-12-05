import { isMouseLikePointerType } from "../../foundation/hover/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	type PointerType,
	REASONS,
	type Scheduler,
	Timeout,
} from "../../foundation/kernel/index.js";
import type {
	TooltipDelayGroupMember,
	TooltipDelayGroupStore,
} from "./tooltip-delay-group-store.js";
import type { TooltipStore } from "./tooltip-store.svelte.js";
import type { TooltipTriggerState } from "./tooltip-types.js";

/** The Tooltip.Trigger props its store reads, when input arrives. */
export interface TooltipTriggerStoreProps<T extends PlatformTypes> {
	/** The tooltip the trigger reads now: its handle's, else its Root's. */
	readonly tooltip: TooltipStore<unknown, T>;
	/** The trigger's id. */
	readonly id: string;
	/** The `disabled` prop: the trigger is disabled with it or with its tooltip. */
	readonly disabled: boolean | undefined;
	/** The `closeOnClick` prop. */
	readonly closeOnClick: boolean;
	/** The hover open delay in the trigger's delay group, in ms. */
	readonly openDelay: number;
}

/** What a tooltip trigger's store is given once. */
export interface TooltipTriggerStoreDeps {
	/** The platform's clock, which times the reopen after a nested trigger. */
	readonly scheduler: Scheduler;
	/**
	 * Lets the platform apply a committed hover change at once (web: `flushSync`), so running
	 * animations see the new state.
	 */
	readonly flush: () => void;
	/** The delay group the trigger takes part in: its Provider's, or the one tooltips share. */
	readonly group: TooltipDelayGroupStore;
}

/** What the platform knows about the pointer moving over the trigger or something inside it. */
export interface TooltipTriggerOver<T extends PlatformTypes = PlatformTypes> {
	/** The trigger element. */
	readonly trigger: T["element"] | null;
	/** Whether the pointer is over an enabled tooltip trigger nested in this one. */
	readonly overNestedTrigger: boolean;
	/** Whether the pointer is over the trigger's own element or something inside it. */
	readonly insideTrigger: boolean;
}

type HoverEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerHover>;
type PressEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerPress>;

/**
 * One tooltip trigger's state its Root doesn't hold: a tooltip trigger nested in it under the
 * pointer, which closes a hover-opened tooltip and vetoes hover opening it, the reopen once the
 * pointer comes back, and a press cancelling a pending open.
 */
export class TooltipTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => TooltipTriggerStoreProps<T>;
	readonly #flush: () => void;
	readonly #group: TooltipDelayGroupStore;

	// 2. Owned objects
	readonly #reopenTimeout: Timeout;
	// Read when input arrives and never rendered, so not reactive: a nested trigger under the
	// pointer, and the pointer's type (cleared when it leaves, unlike the hover's own).
	#overNestedTrigger = false;
	#pointerType: PointerType | undefined = undefined;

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
		this.#flush = deps.flush;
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
				this.#flush();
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
				this.#flush();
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
		this.#pointerType = undefined;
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
