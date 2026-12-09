// ContextMenu's public types on the web. Its own parts are Root, Trigger and Positioner; the rest
// are Menu's parts under ContextMenu's names.
import type {
	ContextMenuRootState,
	ContextMenuTriggerState,
} from "@sohedra/primitives-core/context-menu";
import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { Align, OffsetFunction, Side } from "../../foundation/position/index.js";
import type {
	MenuArrowProps,
	MenuArrowState,
	MenuBackdropProps,
	MenuBackdropState,
	MenuCheckboxItemIndicatorProps,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemProps,
	MenuCheckboxItemState,
	MenuGroupLabelProps,
	MenuGroupLabelState,
	MenuGroupProps,
	MenuGroupState,
	MenuItemProps,
	MenuItemState,
	MenuLinkItemProps,
	MenuLinkItemState,
	MenuPopupProps,
	MenuPopupState,
	MenuPortalProps,
	MenuPortalState,
	MenuPositionerProps,
	MenuPositionerState,
	MenuRadioGroupProps,
	MenuRadioGroupState,
	MenuRadioItemIndicatorProps,
	MenuRadioItemIndicatorState,
	MenuRadioItemProps,
	MenuRadioItemState,
	MenuRootActions,
	MenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootProps,
	MenuSubmenuRootProps,
	MenuSubmenuRootState,
	MenuSubmenuTriggerProps,
	MenuSubmenuTriggerState,
} from "../menu/menu-types.js";

export type { ContextMenuRootState, ContextMenuTriggerState };

/** The actions `bind:this` gives on ContextMenu.Root: `close()` and `unmount()`. */
export type ContextMenuRootActions = MenuRootActions;

/** Why the context menu opened or closed. */
export type ContextMenuRootChangeEventReason = MenuRootChangeEventReason;

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type ContextMenuRootChangeEventDetails = MenuRootChangeEventDetails;

/** The props of ContextMenu.Root. */
export interface ContextMenuRootProps extends Omit<
	MenuRootProps,
	// A context menu opens from a right click or a long press on its trigger area, not from a
	// registered trigger: detached triggers, `modal` and the payload don't apply.
	| "handle"
	| "triggerId"
	| "defaultTriggerId"
	| "modal"
	| "closeParentOnEsc"
	| "onOpenChange"
	| "children"
> {
	/** Event handler called when the menu is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: ContextMenuRootChangeEventDetails) => void)
		| undefined;
	/**
	 * @ignore
	 * @deprecated This prop has no effect on Context Menu.
	 */
	closeParentOnEsc?: MenuRootProps["closeParentOnEsc"] | undefined;
	/** The content of the context menu. */
	children?: Snippet | undefined;
}

/** The props of ContextMenu.Trigger. */
export interface ContextMenuTriggerProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ContextMenuTriggerState,
	HTMLDivElement
> {}

/** The state of ContextMenu.Positioner. */
export interface ContextMenuPositionerState extends MenuPositionerState {}

/** The props of ContextMenu.Positioner. */
export interface ContextMenuPositionerProps extends Omit<
	MenuPositionerProps,
	"anchor" | "positionMethod" | "side" | "sideOffset" | "align" | "alignOffset" | "arrowPadding"
> {
	/**
	 * An element to position the popup against. By default, root context menus are positioned at
	 * the pointer, and submenus are positioned against their trigger.
	 */
	anchor?: MenuPositionerProps["anchor"] | undefined;
	/**
	 * @ignore
	 * @deprecated This prop has no effect on Context Menu.
	 */
	positionMethod?: MenuPositionerProps["positionMethod"] | undefined;
	/**
	 * Which side of the anchor element to align the popup against. May automatically change to
	 * avoid collisions. Submenus default to `'inline-end'`.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in pixels, or a function returning it. Defaults to
	 * `-5` for root context menus when `side` is not specified and `align` is not `'center'`.
	 * Otherwise, it defaults to `0`.
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'start'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in pixels, or a function returning it. Defaults to
	 * `2` for root context menus when `side` is not specified and `align` is not `'center'`.
	 * Otherwise, it defaults to `0`.
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup. Defaults to `0`
	 * for root context menus and `5` for submenus.
	 */
	arrowPadding?: number | undefined;
}

export type ContextMenuBackdropProps = MenuBackdropProps;
export type ContextMenuBackdropState = MenuBackdropState;
export type ContextMenuPortalProps = MenuPortalProps;
export type ContextMenuPortalState = MenuPortalState;
export type ContextMenuPopupProps = MenuPopupProps;
export type ContextMenuPopupState = MenuPopupState;
export type ContextMenuArrowProps = MenuArrowProps;
export type ContextMenuArrowState = MenuArrowState;
export type ContextMenuGroupProps = MenuGroupProps;
export type ContextMenuGroupState = MenuGroupState;
export type ContextMenuGroupLabelProps = MenuGroupLabelProps;
export type ContextMenuGroupLabelState = MenuGroupLabelState;
export type ContextMenuItemProps = MenuItemProps;
export type ContextMenuItemState = MenuItemState;
export type ContextMenuLinkItemProps = MenuLinkItemProps;
export type ContextMenuLinkItemState = MenuLinkItemState;
export type ContextMenuCheckboxItemProps = MenuCheckboxItemProps;
export type ContextMenuCheckboxItemState = MenuCheckboxItemState;
export type ContextMenuCheckboxItemIndicatorProps = MenuCheckboxItemIndicatorProps;
export type ContextMenuCheckboxItemIndicatorState = MenuCheckboxItemIndicatorState;
export type ContextMenuRadioGroupProps<Value = unknown> = MenuRadioGroupProps<Value>;
export type ContextMenuRadioGroupState = MenuRadioGroupState;
export type ContextMenuRadioItemProps = MenuRadioItemProps;
export type ContextMenuRadioItemState = MenuRadioItemState;
export type ContextMenuRadioItemIndicatorProps = MenuRadioItemIndicatorProps;
export type ContextMenuRadioItemIndicatorState = MenuRadioItemIndicatorState;
export type ContextMenuSubmenuRootProps = MenuSubmenuRootProps;
export type ContextMenuSubmenuRootState = MenuSubmenuRootState;
export type ContextMenuSubmenuTriggerProps = MenuSubmenuTriggerProps;
export type ContextMenuSubmenuTriggerState = MenuSubmenuTriggerState;
