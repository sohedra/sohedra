// Drawer's styling hooks on the web: the data attributes and CSS variables its parts render, the
// markers its swipe reads, and how state maps to the attributes. Its Trigger and Close are
// Dialog's, so their attributes are Dialog's under Drawer's names.
import type {
	DrawerIndentState,
	DrawerPopupState,
	DrawerSwipeAreaState,
	DrawerViewportState,
} from "@sohedra/primitives-core/drawer";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { popupTransitionStateMapping } from "../../foundation/popup/index.js";
import {
	DialogCloseDataAttributes,
	DialogTriggerDataAttributes,
} from "../dialog/dialog-attributes.js";

/** Marks Drawer.Content: a mouse press inside it doesn't start a swipe. */
export const DRAWER_CONTENT_ATTRIBUTE = "data-drawer-content";
/** Keeps a press or touch from swiping the drawer (`"x"` / `"y"` for touches along that axis). */
export const SWIPE_IGNORE_ATTRIBUTE = "data-sohedra-swipe-ignore";

/** The CSS variables Drawer.Popup sets. */
export const DrawerPopupCssVariables = {
	/** The number of nested drawers that are currently open. */
	nestedDrawers: "--nested-drawers",
	/** The height of the drawer popup. */
	height: "--drawer-height",
	/** The height of the frontmost open drawer in the current nested drawer stack. */
	frontmostHeight: "--drawer-frontmost-height",
	/** The swipe movement on the X axis. */
	swipeMovementX: "--drawer-swipe-movement-x",
	/** The swipe movement on the Y axis. */
	swipeMovementY: "--drawer-swipe-movement-y",
	/** The snap point offset used for translating the drawer. */
	snapPointOffset: "--drawer-snap-point-offset",
	/** A scalar (0.1-1) used to scale the swipe release transition duration in CSS. */
	swipeStrength: "--drawer-swipe-strength",
} as const;

/** The data attributes Drawer.Popup renders. */
export const DrawerPopupDataAttributes = {
	/** Present when the drawer is open. */
	open: "data-open",
	/** Present when the drawer is closed. */
	closed: "data-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "data-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "data-ending-style",
	/** Present when the drawer is at the expanded (full-height) snap point. */
	expanded: "data-expanded",
	/** Present when a nested drawer is open. */
	nestedDrawerOpen: "data-nested-drawer-open",
	/** Present when a nested drawer is being swiped. */
	nestedDrawerSwiping: "data-nested-drawer-swiping",
	/** Present when the drawer is dismissed by swiping. */
	swipeDismiss: "data-swipe-dismiss",
	/** Indicates the swipe direction (`up`, `down`, `left` or `right`). */
	swipeDirection: "data-swipe-direction",
	/** Present when the drawer is being swiped. */
	swiping: "data-swiping",
} as const;

/** The CSS variables Drawer.Backdrop sets. */
export const DrawerBackdropCssVariables = {
	/** The swipe progress of the drawer gesture. */
	swipeProgress: "--drawer-swipe-progress",
} as const;

/** The data attributes Drawer.Backdrop renders. */
export const DrawerBackdropDataAttributes = {
	/** Present when the drawer is open. */
	open: "data-open",
	/** Present when the drawer is closed. */
	closed: "data-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "data-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "data-ending-style",
} as const;

/** The data attributes Drawer.SwipeArea renders. */
export const DrawerSwipeAreaDataAttributes = {
	/** Present when the drawer is open. */
	open: "data-open",
	/** Present when the drawer is closed. */
	closed: "data-closed",
	/** Present when the swipe area is disabled. */
	disabled: "data-disabled",
	/** Indicates the swipe direction (`up`, `down`, `left` or `right`). */
	swipeDirection: "data-swipe-direction",
	/** Present when the drawer is being swiped. */
	swiping: "data-swiping",
} as const;

/** The CSS variables Drawer.Viewport sets. */
export const DrawerViewportCssVariables = {
	/**
	 * The software keyboard inset, measured from the bottom edge of the layout viewport. Present
	 * only when the drawer is wrapped in `Drawer.VirtualKeyboardProvider`.
	 */
	keyboardInset: "--drawer-keyboard-inset",
} as const;

/** The data attributes Drawer.Viewport renders. */
export const DrawerViewportDataAttributes = {
	/** Present when the drawer is open. */
	open: "data-open",
	/** Present when the drawer is closed. */
	closed: "data-closed",
	/** Present when the drawer begins animating in. */
	startingStyle: "data-starting-style",
	/** Present when the drawer is animating out. */
	endingStyle: "data-ending-style",
	/** Present when the drawer is nested within another drawer. */
	nested: "data-nested",
} as const;

/** The data attributes Drawer.Trigger renders. */
export const DrawerTriggerDataAttributes = DialogTriggerDataAttributes;
/** The data attributes Drawer.Close renders. */
export const DrawerCloseDataAttributes = DialogCloseDataAttributes;

const EXPANDED = { "data-expanded": "" };
const NESTED_DRAWER_OPEN = { "data-nested-drawer-open": "" };
const NESTED_DRAWER_SWIPING = { "data-nested-drawer-swiping": "" };
const SWIPING = { "data-swiping": "" };
const OPEN = { "data-open": "" };
const CLOSED = { "data-closed": "" };
const DISABLED = { "data-disabled": "" };
const ACTIVE = { "data-active": "" };
const INACTIVE = { "data-inactive": "" };

/**
 * Drawer.Popup's state as data attributes: open and transition status, `data-expanded`, the
 * nested drawer marks, `data-swipe-direction` and `data-swiping`.
 */
export const drawerPopupStateMapping: StateAttributesMapping<DrawerPopupState> = {
	open: popupTransitionStateMapping.open,
	transitionStatus: popupTransitionStateMapping.transitionStatus,
	expanded: (value) => (value ? EXPANDED : null),
	nestedDrawerOpen: (value) => (value ? NESTED_DRAWER_OPEN : null),
	nestedDrawerSwiping: (value) => (value ? NESTED_DRAWER_SWIPING : null),
	swipeDirection: (value) => ({ "data-swipe-direction": value }),
	swiping: (value) => (value ? SWIPING : null),
};

/**
 * Drawer.Viewport's state as data attributes: open and transition status, and `data-nested`; no
 * nested-dialog mark (a drawer's popup has its own nested drawer marks).
 */
export const drawerViewportStateMapping: StateAttributesMapping<DrawerViewportState> = {
	open: popupTransitionStateMapping.open,
	transitionStatus: popupTransitionStateMapping.transitionStatus,
	nestedDialogOpen: () => null,
};

/** Drawer.SwipeArea's state: open or closed, swiping, the direction it opens in, disabled. */
export const drawerSwipeAreaStateMapping: StateAttributesMapping<DrawerSwipeAreaState> = {
	open: (value) => (value ? OPEN : CLOSED),
	swiping: (value) => (value ? SWIPING : null),
	swipeDirection: (value) => ({ "data-swipe-direction": value }),
	disabled: (value) => (value ? DISABLED : null),
};

/** Drawer.Indent's and Drawer.IndentBackground's state: `data-active` or `data-inactive`. */
export const drawerIndentStateMapping: StateAttributesMapping<DrawerIndentState> = {
	active: (value) => (value ? ACTIVE : INACTIVE),
};
