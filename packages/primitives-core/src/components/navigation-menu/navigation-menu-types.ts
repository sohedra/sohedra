import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Rect,
	InteractionEventType,
	Bound,
	Scheduler,
} from "../../foundation/kernel/index.js";
import type { PopupStoreDeps } from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { NavigationMenuStore } from "./navigation-menu-store.svelte.js";

/** The direction another trigger was activated from (`data-activation-direction`). */
export type NavigationMenuActivationDirection = "left" | "right" | "up" | "down" | null;

/** The axis a navigation menu's items are laid out along. */
export type NavigationMenuOrientation = "horizontal" | "vertical";

/** The state of NavigationMenu.Root, which its `render` snippet, `class` and `style` receive. */
export interface NavigationMenuRootState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** Whether the navigation menu is nested. */
	nested: boolean;
}

/** Why the navigation menu opened or closed. */
export type NavigationMenuRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.triggerHover
	| typeof REASONS.outsidePress
	| typeof REASONS.listNavigation
	| typeof REASONS.focusOut
	| typeof REASONS.escapeKey
	| typeof REASONS.linkPress
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type NavigationMenuRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	NavigationMenuRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of NavigationMenu.List. */
export interface NavigationMenuListState {
	/** If `true`, the popup is open. */
	open: boolean;
}

/** The state of NavigationMenu.Item. */
export interface NavigationMenuItemState {}

/** The state of NavigationMenu.Trigger. */
export interface NavigationMenuTriggerState {
	/** If `true`, the popup is open and the item is active. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of NavigationMenu.Content. */
export interface NavigationMenuContentState {
	/** If `true`, the component is open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** The direction of the activation. */
	activationDirection: NavigationMenuActivationDirection;
}

/** The state of NavigationMenu.Link. */
export interface NavigationMenuLinkState {
	/** Whether the link is the currently active page. */
	active: boolean;
}

/** The state of NavigationMenu.Icon. */
export interface NavigationMenuIconState {
	/** Whether the navigation menu is open and the item is active. */
	open: boolean;
}

/** The state of NavigationMenu.Portal. */
export interface NavigationMenuPortalState {}

/** The state of NavigationMenu.Positioner. */
export interface NavigationMenuPositionerState {
	/** Whether the navigation menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: boolean;
}

/** The state of NavigationMenu.Viewport. */
export interface NavigationMenuViewportState {}

/** The state of NavigationMenu.Popup. */
export interface NavigationMenuPopupState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** The transition status of the popup. */
	transitionStatus: TransitionStatus;
	/** The side of the anchor the popup is positioned on. */
	side: Side;
	/** The alignment of the popup relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
}

/** The state of NavigationMenu.Backdrop. */
export interface NavigationMenuBackdropState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** The transition status of the popup. */
	transitionStatus: TransitionStatus;
}

/** The state of NavigationMenu.Arrow. */
export interface NavigationMenuArrowState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** Where the previous and the newly activated trigger sit, measured by the platform. */
export interface ActivationRects {
	readonly previous: Pick<Rect, "x" | "y">;
	readonly next: Pick<Rect, "x" | "y">;
}

/** The NavigationMenu.Trigger props the store reads. */
export interface NavigationMenuTriggerStoreProps<T extends PlatformTypes> {
	/** The value of the item the trigger is in. */
	readonly itemValue: unknown;
	/** Whether the trigger ignores user interaction. */
	readonly disabled: boolean;
	/** The trigger element, once mounted. */
	readonly element: T["element"] | null;
}

/** What a trigger is given once. */
export interface NavigationMenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The navigation menu the trigger belongs to. */
	readonly root: NavigationMenuStore<unknown, T>;
	/** The platform's timers: how long a hover-opened menu ignores a click on its trigger. */
	readonly scheduler: Scheduler;
}

export type EventDetails<T extends PlatformTypes> = Omit<
	NavigationMenuRootChangeEventDetails<T>,
	"preventUnmountOnClose"
>;

/** The interaction that activates a trigger, in core's vocabulary. */
export type ActivationEventType = Extract<InteractionEventType, "click" | "mouseenter" | "keydown">;

/** The NavigationMenu.Root props the store reads. The `value` binding is one of the deps. */
export interface NavigationMenuStoreProps<Value, T extends PlatformTypes> {
	/** The `defaultValue` prop: the item first open. */
	readonly defaultValue: Value | null | undefined;
	/** Called when the open item changes; it may cancel the change. */
	readonly onValueChange:
		| ((value: Value | null, details: NavigationMenuRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called once the popup's enter or exit animations finished. */
	readonly onOpenChangeComplete: ((open: boolean) => void) | undefined;
	/** How long the pointer rests on a trigger before its content opens. */
	readonly delay: number | undefined;
	/** How long the menu waits before closing once the pointer left. */
	readonly closeDelay: number | undefined;
	/** The axis the items are laid out along. */
	readonly orientation: NavigationMenuOrientation | undefined;
}

/** What a navigation menu is given once, from around its Root. */
export interface NavigationMenuStoreDeps<Value, T extends PlatformTypes> extends Omit<
	PopupStoreDeps<T>,
	"open" | "nested"
> {
	/** The `value` binding. */
	readonly value: Bound<Value | null | undefined>;
	/**
	 * The navigation menu this one is nested in (a Root inside another one's Content). Only such a
	 * menu is nested; one inside another kind of popup is a top-level menu.
	 */
	readonly parent: NavigationMenuStore<unknown, T> | null;
	/** The menu's node in the popup tree: popups inside its parts are its children. */
	readonly nodeId: string;
	/** The enclosing popup's node, if any. */
	readonly parentNodeId: string | null;
}

/** The menu unmounted after a close that returns focus: the platform focuses `trigger` if lost. */
export interface NavigationMenuReturnFocus<T extends PlatformTypes> {
	readonly trigger: T["element"];
	/** The platform moved focus to the trigger. */
	readonly focused: () => void;
}

/** The events a navigation menu emits for its platform. */
export type NavigationMenuEvents<T extends PlatformTypes> = {
	returnfocus: NavigationMenuReturnFocus<T>;
};

export type Details<T extends PlatformTypes> = NavigationMenuRootChangeEventDetails<T>;

/** The NavigationMenu.Content props the store reads. */
export interface NavigationMenuContentStoreProps {
	/** The value of the item the content is in. */
	readonly itemValue: unknown;
	/** Whether the content stays mounted while closed. */
	readonly keepMounted: boolean;
}

/** What a content is given once. */
export interface NavigationMenuContentStoreDeps<T extends PlatformTypes> {
	/** The navigation menu the content belongs to. */
	readonly root: NavigationMenuStore<unknown, T>;
	/** The platform's timers: the content's presence. */
	readonly scheduler: Scheduler;
}

/** Where a content renders: moved into the Viewport, in place (hidden), or not at all. */
export type NavigationMenuContentPlacement = "viewport" | "inline" | "none";
