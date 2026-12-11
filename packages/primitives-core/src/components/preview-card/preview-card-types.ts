import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	PlatformEvent,
} from "../../foundation/kernel/index.js";
import type { PopupTree, OpenChangeFacts } from "../../foundation/popup-base/index.js";
import type {
	PopupStoreProps,
	PopupStoreDeps,
	PopupTriggerData,
} from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { PreviewCardHandle } from "./preview-card-handle.js";

/** Why a preview card skips its transitions (`data-instant`). */
export type PreviewCardInstantType = "dismiss" | "focus" | undefined;

/** The state of PreviewCard.Root, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardRootState {}

/** Why the preview card opened or closed. */
export type PreviewCardRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type PreviewCardRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	PreviewCardRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of PreviewCard.Trigger, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardTriggerState {
	/** Whether the preview card is currently open and was opened by this trigger. */
	open: boolean;
}

/** The state of PreviewCard.Portal, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPortalState {}

/** The state of PreviewCard.Positioner, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPositionerState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: PreviewCardInstantType;
}

/** The state of PreviewCard.Popup, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPopupState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether transitions should be skipped. */
	instant: PreviewCardInstantType;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of PreviewCard.Arrow, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardArrowState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** The state of PreviewCard.Backdrop, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardBackdropState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of PreviewCard.Viewport, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardViewportState {
	/** The activation direction of the transitioned content. */
	activationDirection: string | undefined;
	/** Whether the viewport is currently transitioning between contents. */
	transitioning: boolean;
	/** Present if animations should be instant. */
	instant: PreviewCardInstantType;
}

/** A box in viewport coordinates. */
export interface LineBox {
	readonly left: number;
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
}

/** Where the pointer was on a wrapped trigger: its point and the line under it. */
export interface InlineRectCoords<Handle = unknown> {
	readonly x: number;
	readonly y: number;
	/** The line under the pointer when it was captured. */
	readonly lineIndex?: number | undefined;
	/** The trigger whose line boxes these coordinates belong to. */
	readonly element: Handle;
}

/** The PreviewCard.Root props the store reads. The `open` binding is one of the deps. */
export interface PreviewCardStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	PreviewCardRootChangeEventDetails<T>
> {
	/** The handle that controls the card and its detached triggers. */
	readonly handle?: PreviewCardHandle<Payload> | undefined;
}

/** What a preview card is given once: the popup's deps, and what is around its Root. */
export interface PreviewCardStoreDeps<
	T extends PlatformTypes = PlatformTypes,
> extends PopupStoreDeps<T> {
	/** The platform's event for a change no native event caused (the trigger unmounting). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/**
	 * The popup tree the card is rendered in, when it isn't its own: an outermost card starts a
	 * tree, so a press in it marks the enclosing popup in this one.
	 */
	readonly enclosingTree?: PopupTree<T> | null | undefined;
}

/** What the platform knows about a card's open change, passed with {@link PreviewCardStore.setOpen}. */
export interface PreviewCardOpenChangeFacts<
	T extends PlatformTypes = PlatformTypes,
> extends OpenChangeFacts {
	/** For a hover open: the point on the trigger, with the line under it, the card anchors to. */
	readonly inlinePoint?: InlineRectCoords<T["element"]> | undefined;
}

/** Data the trigger that owns the card forwards to it. */
export interface PreviewCardTriggerData<Payload> extends PopupTriggerData<Payload> {
	readonly closeDelay: number;
}

export type Details<T extends PlatformTypes> = PreviewCardRootChangeEventDetails<T>;
