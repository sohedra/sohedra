// Drawer's styling hooks on Lynx: the classes and CSS variables its parts render, and how state maps
// to the classes. Its Trigger, Backdrop and Close are Dialog's.
import type {
	DrawerIndentState,
	DrawerPopupState,
	DrawerViewportState,
} from "@sohedra/primitives-core/drawer";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { popupTransitionStateMapping } from "../../foundation/popup/index.js";
import { DialogCloseClasses, DialogTriggerClasses } from "../dialog/dialog-attributes.js";

/** The CSS variables Drawer.Popup sets. */
export const DrawerPopupCssVariables = {
	/** The number of nested drawers that are currently open. */
	nestedDrawers: "--nested-drawers",
	/** The height of the drawer popup. */
	height: "--drawer-height",
	/** The height of the frontmost open drawer in the current nested drawer stack. */
	frontmostHeight: "--drawer-frontmost-height",
	/**
	 * The swipe movement on the X axis. The popup follows the finger once a class of its own uses it in
	 * `transform`: Lynx reads no variable in an inline one.
	 */
	swipeMovementX: "--drawer-swipe-movement-x",
	/** The swipe movement on the Y axis, for the same `transform`. */
	swipeMovementY: "--drawer-swipe-movement-y",
	/** The snap point offset used for translating the drawer. */
	snapPointOffset: "--drawer-snap-point-offset",
	/** A scalar (0.1-1) used to scale the swipe release transition duration in CSS. */
	swipeStrength: "--drawer-swipe-strength",
} as const;

/** The classes Drawer.Popup renders. */
export const DrawerPopupClasses = {
	/** Present when the drawer is open. */
	open: "ui-open",
	/** Present when the drawer is closed. */
	closed: "ui-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "ui-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "ui-ending-style",
	/** Present when the drawer is at the expanded (full-height) snap point. */
	expanded: "ui-expanded",
	/** Present when a nested drawer is open. */
	nestedDrawerOpen: "ui-nested-drawer-open",
	/** Present when a nested drawer is being swiped. */
	nestedDrawerSwiping: "ui-nested-drawer-swiping",
	/** Present when the drawer is dismissed by swiping. */
	swipeDismiss: "ui-swipe-dismiss",
	/** Indicates the swipe direction (`up`, `down`, `left` or `right`). */
	swipeDirection: "ui-swipe-direction",
	/** Present when the drawer is being swiped. */
	swiping: "ui-swiping",
} as const;

/** The CSS variables Drawer.Backdrop sets. */
export const DrawerBackdropCssVariables = {
	/** The swipe progress of the drawer gesture. */
	swipeProgress: "--drawer-swipe-progress",
	/** What is left of it, 1 at rest: Lynx takes no `calc()` in the `opacity` that fades a backdrop. */
	swipeRemaining: "--drawer-swipe-remaining",
} as const;

/** The classes Drawer.Backdrop renders. */
export const DrawerBackdropClasses = {
	/** Present when the drawer is open. */
	open: "ui-open",
	/** Present when the drawer is closed. */
	closed: "ui-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "ui-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "ui-ending-style",
} as const;

/** The classes Drawer.Viewport renders. */
export const DrawerViewportClasses = {
	/** Present when the drawer is open. */
	open: "ui-open",
	/** Present when the drawer is closed. */
	closed: "ui-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "ui-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "ui-ending-style",
	/** Present when the drawer is nested within another drawer. */
	nested: "ui-nested",
} as const;

/** The classes Drawer.Trigger renders. */
export const DrawerTriggerClasses = DialogTriggerClasses;
/** The classes Drawer.Close renders. */
export const DrawerCloseClasses = DialogCloseClasses;

/** The classes Drawer.Indent and Drawer.IndentBackground render. */
export const DrawerIndentClasses = {
	/** Present when any drawer within the provider is open. */
	active: "ui-active",
	/** Present when no drawer within the provider is open. */
	inactive: "ui-inactive",
} as const;

/** Drawer.Popup's state → classes. */
export const drawerPopupStateMapping: StateAttributesMapping<DrawerPopupState> = {
	...popupTransitionStateMapping,
	nestedDrawerOpen: (value) => (value ? DrawerPopupClasses.nestedDrawerOpen : null),
	nestedDrawerSwiping: (value) => (value ? DrawerPopupClasses.nestedDrawerSwiping : null),
	swipeDirection: (value) => `${DrawerPopupClasses.swipeDirection}-${value}`,
	swiping: (value) => (value ? DrawerPopupClasses.swiping : null),
};

/**
 * Drawer.Viewport's state → classes: no nested-dialog mark, as a drawer's popup has its own nested
 * drawer marks.
 */
export const drawerViewportStateMapping: StateAttributesMapping<DrawerViewportState> = {
	...popupTransitionStateMapping,
	nestedDialogOpen: () => null,
};

/** Drawer.Indent's and Drawer.IndentBackground's state → `ui-active` or `ui-inactive`. */
export const drawerIndentStateMapping: StateAttributesMapping<DrawerIndentState> = {
	active: (value) => (value ? DrawerIndentClasses.active : DrawerIndentClasses.inactive),
};
