import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Scheduler,
	PlatformEvent,
} from "../../foundation/kernel/index.js";
import type {
	PopupStoreProps,
	PopupStoreDeps,
	PopupTriggerData,
} from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { TooltipDelayGroup } from "./tooltip-delay-group.js";
import type { TooltipHandle } from "./tooltip-handle.js";
import type { TooltipStore } from "./tooltip-store.svelte.js";

/** Why a tooltip skips its transitions (`data-instant`). */
export type TooltipInstantType = "delay" | "dismiss" | "focus" | undefined;

/** The axis a tooltip follows the cursor on. */
export type TooltipTrackCursorAxis = "none" | "x" | "y" | "both";

/** The state of Tooltip.Root, which its `render` snippet, `class` and `style` receive. */
export interface TooltipRootState {}

/** Why the tooltip opened or closed. */
export type TooltipRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.disabled
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type TooltipRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	TooltipRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of Tooltip.Provider: it has no fields. */
export interface TooltipProviderState {}

/** The state of Tooltip.Trigger, which its `render` snippet, `class` and `style` receive. */
export interface TooltipTriggerState {
	/** Whether the tooltip is currently open and was opened by this trigger. */
	open: boolean;
}

/** The state of Tooltip.Portal, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPortalState {}

/** The state of Tooltip.Positioner, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPositionerState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: string | undefined;
}

/** The state of Tooltip.Popup, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPopupState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether transitions should be skipped. */
	instant: TooltipInstantType;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Tooltip.Arrow, which its `render` snippet, `class` and `style` receive. */
export interface TooltipArrowState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
	/** Whether transitions should be skipped. */
	instant: TooltipInstantType;
}

/** The state of Tooltip.Viewport, which its `render` snippet, `class` and `style` receive. */
export interface TooltipViewportState {
	/** The activation direction of the transitioned content. */
	activationDirection: string | undefined;
	/** Whether the viewport is currently transitioning between contents. */
	transitioning: boolean;
	/** Present if animations should be instant. */
	instant: TooltipInstantType;
}

/** The Tooltip.Provider props the group reads. */
export interface TooltipDelayGroupProps {
	/** The open delay of the group's tooltips. */
	readonly delay: number | undefined;
	/** The close delay of the group's tooltips. */
	readonly closeDelay: number | undefined;
	/** How long after a close the next tooltip still opens instantly. */
	readonly timeout: number;
}

/** What a delay group is given once. */
export interface TooltipDelayGroupDeps {
	/** The platform's clock, which times the group's instant phase. */
	readonly scheduler: Scheduler;
	/**
	 * Whether the group comes from a Tooltip.Provider.
	 * @default true
	 */
	readonly hasProvider?: boolean | undefined;
}

/** A trigger taking part in the group, as getters. */
export interface TooltipDelayGroupMember {
	/** Its popup's id: every trigger of one popup is the same member of the group. */
	readonly id: string;
	/** Whether its popup is open and was opened by this trigger. */
	readonly open: boolean;
	/** Whether its popup is open, by any trigger. */
	readonly popupOpen: boolean;
	/** Whether its popup skips its transitions because the group is in its instant phase. */
	setInstantPhase(value: boolean): void;
	/**
	 * What the group keeps of it while it is the open one, bound to its popup now: a detached
	 * trigger's popup changes when its Root remounts, and a later sibling must not close the new one.
	 */
	capture(): TooltipDelayGroupCurrent;
}

/** The open member's popup, as the group keeps it. */
export interface TooltipDelayGroupCurrent {
	/** Whether the popup skips its transitions because the group is in its instant phase. */
	setInstantPhase(value: boolean): void;
	/** Closes the popup because another member opened (reason `none`). */
	closeForSibling(): void;
}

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

export type Details<T extends PlatformTypes> = TooltipRootChangeEventDetails<T>;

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
	readonly group: TooltipDelayGroup;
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

export type HoverEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerHover>;

export type PressEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.triggerPress>;
