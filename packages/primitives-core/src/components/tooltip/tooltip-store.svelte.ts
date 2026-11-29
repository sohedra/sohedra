import type { DismissInteractionProps } from "../../foundation/dismiss/index.js";
import type { HoverInteraction } from "../../foundation/hover/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import {
	hoverOpenInstantType,
	POPUP_BEHAVIOR,
	type PopupHooks,
	type PopupRequest,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
	type PopupTriggerData,
} from "../../foundation/popup/index.js";
import {
	type AnchoredViewportState,
	CursorTracking,
	type PositionerStore,
} from "../../foundation/position/index.js";
import type { TooltipHandle } from "./tooltip-handle.js";
import {
	isTooltipPopupHoverable,
	tooltipInstantType,
	tooltipInteractionsActive,
	tooltipPositionerIgnoresPointer,
	tooltipPositionerInstant,
} from "./tooltip-rules.js";
import type {
	TooltipArrowState,
	TooltipInstantType,
	TooltipPopupState,
	TooltipPositionerState,
	TooltipRootChangeEventDetails,
	TooltipTrackCursorAxis,
	TooltipViewportState,
} from "./tooltip-types.js";

/** The Tooltip.Root props the store reads. The `open` binding is one of the deps. */
export interface TooltipStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	TooltipRootChangeEventDetails<T>
> {
	/** The `disabled` prop: a disabled tooltip never opens. */
	readonly disabled: boolean | undefined;
	/** The `disableHoverablePopup` prop. */
	readonly disableHoverablePopup: boolean | undefined;
	/** The `trackCursorAxis` prop. */
	readonly trackCursorAxis: TooltipTrackCursorAxis | undefined;
	/** The handle that controls the tooltip and its detached triggers. */
	readonly handle?: TooltipHandle<Payload> | undefined;
}

/** What a tooltip is given once: the popup's deps and the event of a change without one. */
export interface TooltipStoreDeps<
	T extends PlatformTypes = PlatformTypes,
> extends PopupStoreDeps<T> {
	/** The platform's event for a change no native event caused (a disabled Root closing). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/** Data the trigger that owns the tooltip forwards to it. */
export interface TooltipTriggerData<Payload> extends PopupTriggerData<Payload> {
	readonly closeOnClick: boolean;
	readonly closeDelay: number;
}

type Details<T extends PlatformTypes> = TooltipRootChangeEventDetails<T>;

/** Tooltip's kind of popup: its name and its behaviour row. */
const TOOLTIP_KIND: PopupStoreKind = {
	name: "Tooltip",
	behavior: POPUP_BEHAVIOR.tooltip,
};

/** A tooltip's state, shared by its parts through the web's `TooltipRootContext`. */
export class TooltipStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
> extends PopupStore<Payload, T, Details<T>> {
	// 1. Inputs
	readonly #props: () => TooltipStoreProps<Payload, T>;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none>;

	/**
	 * What Tooltip adds to the open pipeline: each accepted change sets the instant type it implies
	 * and drops the payload of an opening no trigger owns, and an active trigger that unmounts
	 * closes it.
	 */
	protected readonly hooks: PopupHooks<Details<T>> = {
		opened: (_tooltip, request) => this.#accepted(request),
		closed: (_tooltip, request) => this.#accepted(request),
		lostTrigger: () => this.#closeWithoutEvent(REASONS.none),
	};

	// 2. Owned objects
	/** The tooltip's hover state, always built: Tooltip's behaviour row has `hover`. */
	declare readonly hover: HoverInteraction<T>;
	/**
	 * The tooltip following the pointer (`trackCursorAxis`): its Root and its triggers, which may
	 * be outside the Root, tell it where the pointer is.
	 */
	readonly cursor: CursorTracking<T>;

	// Forwarded from the trigger that owns the tooltip (`closeOnClick` also on each press).
	#closeOnClick = $state(true);
	#closeDelay = $state(0);
	// Set by the delay group of the trigger that opened it.
	#instantPhase = $state(false);
	// The virtual element a cursor-tracking tooltip is positioned against: opaque here.
	#positionReference: object | null = $state.raw(null);

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** The `disabled` prop. */
	readonly disabled: boolean = $derived.by(() => this.#props().disabled ?? false);
	readonly #disableHoverablePopup: boolean = $derived.by(
		() => this.#props().disableHoverablePopup ?? false,
	);
	/** The `trackCursorAxis` prop. */
	readonly trackCursorAxis: TooltipTrackCursorAxis = $derived.by(
		() => this.#props().trackCursorAxis ?? "none",
	);
	/** Why the tooltip skips its transitions (`data-instant`). */
	readonly instant: TooltipInstantType = $derived.by(() =>
		tooltipInstantType(
			this.transitionStatus === "ending",
			this.openChangeReason,
			this.#instantPhase,
			this.instantType,
		),
	);
	/** The Positioner's `instant`: `tracking-cursor` while it follows the cursor. */
	readonly positionerInstant: string | undefined = $derived.by(() =>
		tooltipPositionerInstant(this.trackCursorAxis, this.instant),
	);
	/** Whether the Positioner lets pointer input through. */
	readonly positionerIgnoresPointer: boolean = $derived.by(() =>
		tooltipPositionerIgnoresPointer(this.open, this.trackCursorAxis, this.#disableHoverablePopup),
	);
	/** Whether the safe polygon keeps it open while the pointer travels to the popup. */
	readonly hoverablePopup: boolean = $derived.by(() =>
		isTooltipPopupHoverable(this.#disableHoverablePopup, this.trackCursorAxis),
	);
	/**
	 * Whether the Root's interactions (dismissal, cursor tracking) reach the triggers and the popup
	 * now.
	 */
	readonly interactionPropsActive: boolean = $derived.by(() =>
		tooltipInteractionsActive(this.open, this.mounted, this.disabled, this.trackCursorAxis),
	);
	/** Whether a hovered tooltip stays open: unless it is disabled. */
	readonly hoverPopupEnabled: boolean = $derived.by(() => !this.disabled);
	/** A tooltip takes no focus: its Popup manages none. */
	readonly focusManagerDisabled = true;
	/** A tooltip never traps focus. */
	readonly focusManagerModal = false;
	/** A tooltip never locks the page scroll. */
	readonly anchoredScrollLockEnabled = false;
	/** A tooltip's Positioner is never `inert`. */
	readonly positionerInert = false;

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => TooltipStoreProps<Payload, T>, deps: TooltipStoreDeps<T>) {
		super(props, { ...deps, kind: TOOLTIP_KIND });
		this.#props = props;
		this.#changeEvent = deps.changeEvent;
		this.cursor = new CursorTracking<T>(
			() => ({
				enabled: !this.disabled && this.trackCursorAxis !== "none",
				axis: this.trackCursorAxis === "none" ? "both" : this.trackCursorAxis,
			}),
			{ popup: this, setReference: this.setPositionReference },
		);
	}

	/** A disabled tooltip isn't dismissed; a press on a trigger closes one with `closeOnClick`. */
	protected override get dismissProps(): DismissInteractionProps {
		return {
			...super.dismissProps,
			enabled: !this.disabled,
			closesOnTriggerPress: this.#closeOnClick,
		};
	}

	/** The handle that controls the tooltip and its detached triggers. */
	get handle(): TooltipHandle<Payload> | undefined {
		return this.#props().handle;
	}

	/** The owning trigger's hover close delay, for the popup. */
	get closeDelay(): number {
		return this.#closeDelay;
	}

	/** The virtual element a cursor-tracking tooltip is positioned against, if any. */
	get positionReference(): object | null {
		return this.#positionReference;
	}

	/**
	 * Whether a hover-opened tooltip is open: a pointer over a nested trigger closes it, while
	 * focus or press openings stay.
	 */
	get isHoverOpen(): boolean {
		return this.open && this.openChangeReason === REASONS.triggerHover;
	}

	/** Whether the trigger `triggerId` gets the Root's interaction props. */
	appliesRootTriggerProps(triggerId: string | undefined): boolean {
		return this.activeTrigger.isMountedBy(triggerId) || this.trackCursorAxis !== "none";
	}

	/** Whether a trigger opens the tooltip on hover: unless it, or the tooltip, is disabled. */
	triggerHoverEnabled(_openOnHover: boolean, disabled: boolean): boolean {
		return !disabled;
	}

	/** A tooltip's trigger renders no focus guards. */
	hasTriggerFocusGuards(): boolean {
		return false;
	}

	/** A tooltip takes no focus: the prop is the only initial focus. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): Target | true {
		return initialFocus ?? true;
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: PositionerStore<T>): TooltipPositionerState {
		return {
			open: this.open,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
			instant: this.positionerInstant,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: PositionerStore<T>): TooltipPopupState {
		return {
			open: this.open,
			side: positioner.side,
			align: positioner.align,
			instant: this.instant,
			transitionStatus: this.transitionStatus,
		};
	}

	/** The Arrow part's state, from its Positioner's measured `positioner`. */
	arrowState(positioner: PositionerStore<T>): TooltipArrowState {
		return {
			open: this.open,
			side: positioner.side,
			align: positioner.align,
			uncentered: positioner.arrowUncentered,
			instant: this.instant,
		};
	}

	/** The Viewport part's state, from the state its content store gives. */
	viewportState(viewport: AnchoredViewportState): TooltipViewportState {
		return {
			activationDirection: viewport.activationDirection,
			transitioning: viewport.transitioning,
			instant: this.instant,
		};
	}

	// 4. Intents
	/** Whether the tooltip skips its transitions because its delay group is in its instant phase. */
	setInstantPhase = (value: boolean): void => {
		this.#instantPhase = value;
	};

	/** The pressed trigger's `closeOnClick`. */
	setCloseOnClick = (value: boolean): void => {
		this.#closeOnClick = value;
	};

	/** The virtual element to position against (`null` gives the tooltip its anchor back). */
	setPositionReference = (reference: object | null): void => {
		this.#positionReference = reference;
	};

	/** Applies the owning trigger's forwarded data. */
	override applyTriggerData(data: TooltipTriggerData<Payload>): void {
		super.applyTriggerData(data);
		this.#closeOnClick = data.closeOnClick;
		this.#closeDelay = data.closeDelay;
	}

	/**
	 * A press on a trigger cancels a pending hover or focus open without reporting a change: the
	 * popup's interactions hear a close.
	 */
	cancelPendingOpen = (event: PlatformEvent<T, typeof REASONS.triggerPress>): void => {
		this.announce(false, createChangeEventDetails(REASONS.triggerPress, event), {});
	};

	/** Closes the tooltip because another one in its delay group opened. */
	closeForSibling = (): void => {
		this.#closeWithoutEvent(REASONS.none);
	};

	/** An accepted change, after the commit. */
	#accepted({ next, details }: PopupRequest<Details<T>>): void {
		// An open popup without a trigger has no payload.
		if (next && this.activeTriggerId == null) {
			this.clearPayload();
		}
		this.setInstantType(hoverOpenInstantType(next, details.reason, this.storedInstantType));
	}

	/**
	 * Closes the tooltip for a reason no native event carries (`none`, `disabled`), and returns
	 * whether `onOpenChange` let it.
	 */
	#closeWithoutEvent(reason: typeof REASONS.none | typeof REASONS.disabled): boolean {
		// A generic `T` hides that the platform's event for both reasons is its event for `none`.
		const event = this.#changeEvent() as PlatformEvent<T, typeof reason>;
		const details = createChangeEventDetails<typeof reason, {}, T>(reason, event);
		// A generic `Details` hides that both reasons are among the store's.
		this.setOpen(false, details as Omit<Details<T>, "preventUnmountOnClose">);
		return !details.isCanceled;
	}

	// 5. Lifetime. Called once by Tooltip.Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	override connect(): void {
		super.connect();
		this.cursor.connect();
		// A Root that becomes disabled while open closes.
		watch([() => this.open, () => this.disabled], ([open, disabled]) => {
			if (open && disabled) {
				this.#closeWithoutEvent(REASONS.disabled);
			}
		});
	}
}
