// ContextMenu's public types on the terminal. Its own parts are Root, Trigger and Positioner; the rest
// are Menu's parts under ContextMenu's names.
import type {
	ContextMenuRootState,
	ContextMenuTriggerState,
} from "@sohedra/primitives-core/context-menu";
import type { Align, OffsetFunction, Side } from "@sohedra/primitives-core/foundation/position";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";
import type {
	MenuArrowProps,
	MenuBackdropProps,
	MenuCheckboxItemIndicatorProps,
	MenuCheckboxItemProps,
	MenuGroupLabelProps,
	MenuGroupProps,
	MenuItemProps,
	MenuPopupProps,
	MenuPortalProps,
	MenuPositionerProps,
	MenuRadioGroupProps,
	MenuRadioItemIndicatorProps,
	MenuRadioItemProps,
	MenuRootActions,
	MenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootProps,
	MenuSubmenuRootProps,
	MenuSubmenuTriggerProps,
} from "../menu/menu-types.js";

export type { ContextMenuRootState, ContextMenuTriggerState };

// The states of the parts that are Menu's, under ContextMenu's names.
export type {
	MenuArrowState as ContextMenuArrowState,
	MenuBackdropState as ContextMenuBackdropState,
	MenuCheckboxItemIndicatorState as ContextMenuCheckboxItemIndicatorState,
	MenuCheckboxItemState as ContextMenuCheckboxItemState,
	MenuGroupLabelState as ContextMenuGroupLabelState,
	MenuGroupState as ContextMenuGroupState,
	MenuItemState as ContextMenuItemState,
	MenuPopupState as ContextMenuPopupState,
	MenuPortalState as ContextMenuPortalState,
	MenuPositionerState as ContextMenuPositionerState,
	MenuRadioGroupState as ContextMenuRadioGroupState,
	MenuRadioItemIndicatorState as ContextMenuRadioItemIndicatorState,
	MenuRadioItemState as ContextMenuRadioItemState,
	MenuSubmenuRootState as ContextMenuSubmenuRootState,
	MenuSubmenuTriggerState as ContextMenuSubmenuTriggerState,
} from "../menu/menu-types.js";

/** The actions `bind:this` gives on ContextMenu.Root: `close()` and `unmount()`. */
export type ContextMenuRootActions = MenuRootActions;

/** Why the context menu opened or closed. */
export type ContextMenuRootChangeEventReason = MenuRootChangeEventReason;

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type ContextMenuRootChangeEventDetails = MenuRootChangeEventDetails;

/** The props of ContextMenu.Root. */
export interface ContextMenuRootProps extends Omit<
	MenuRootProps,
	// A context menu opens from a right click on its trigger area, not from a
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
	/** The content of the context menu. */
	children?: Snippet | undefined;
}

/** The props of ContextMenu.Trigger. The keys open the menu below what has focus in the area. */
export interface ContextMenuTriggerProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	ContextMenuTriggerState
> {}

/** The props of ContextMenu.Positioner. */
export interface ContextMenuPositionerProps extends Omit<
	MenuPositionerProps,
	"anchor" | "side" | "sideOffset" | "align" | "alignOffset" | "arrowPadding"
> {
	/**
	 * An element to position the popup against. By default, root context menus are positioned at
	 * the mouse, and submenus are positioned against their trigger.
	 */
	anchor?: MenuPositionerProps["anchor"] | undefined;
	/**
	 * Which side of the anchor element to align the popup against. May automatically change to
	 * avoid collisions. Submenus default to `'inline-end'`.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in cells, or a function returning it.
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'start'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in cells, or a function returning it.
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup.
	 * @default 0
	 */
	arrowPadding?: number | undefined;
}

export type ContextMenuBackdropProps = MenuBackdropProps;
export type ContextMenuPortalProps = MenuPortalProps;
export type ContextMenuPopupProps = MenuPopupProps;
export type ContextMenuArrowProps = MenuArrowProps;
export type ContextMenuGroupProps = MenuGroupProps;
export type ContextMenuGroupLabelProps = MenuGroupLabelProps;
export type ContextMenuItemProps = MenuItemProps;
export type ContextMenuCheckboxItemProps = MenuCheckboxItemProps;
export type ContextMenuCheckboxItemIndicatorProps = MenuCheckboxItemIndicatorProps;
export type ContextMenuRadioGroupProps<Value = unknown> = MenuRadioGroupProps<Value>;
export type ContextMenuRadioItemProps = MenuRadioItemProps;
export type ContextMenuRadioItemIndicatorProps = MenuRadioItemIndicatorProps;
export type ContextMenuSubmenuRootProps = MenuSubmenuRootProps;
export type ContextMenuSubmenuTriggerProps = MenuSubmenuTriggerProps;
