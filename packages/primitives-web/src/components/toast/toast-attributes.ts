// Toast's styling hooks on the web: the data attributes and CSS variables its parts render, and
// how state maps to the attributes.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { transitionStatusMapping } from "../../foundation/presence/index.js";
import type { ToastArrowState, ToastPositionerState, ToastRootState } from "./toast-types.js";

/** The data attributes Toast.Viewport renders. */
export const ToastViewportDataAttributes = {
	/**
	 * Indicates toasts are expanded in the viewport.
	 * @type {boolean}
	 */
	expanded: "data-expanded",
} as const;

/** The CSS variables Toast.Viewport sets. */
export const ToastViewportCssVariables = {
	/**
	 * Indicates the height of the frontmost toast.
	 * @type {number}
	 */
	frontmostHeight: "--toast-frontmost-height",
} as const;

/** The data attributes Toast.Root renders. */
export const ToastRootDataAttributes = {
	/** Present when the toast is expanded in the viewport. */
	expanded: "data-expanded",
	/** Present when the toast was limited because the toast limit was exceeded. */
	limited: "data-limited",
	/** The type of the toast. */
	type: "data-type",
	/** Present when the toast is being swiped. */
	swiping: "data-swiping",
	/**
	 * The direction the toast was swiped.
	 * @type {'up' | 'down' | 'left' | 'right'}
	 */
	swipeDirection: "data-swipe-direction",
	/** Present when the toast begins animating in. */
	startingStyle: "data-starting-style",
	/** Present when the toast is animating out. */
	endingStyle: "data-ending-style",
} as const;

/** The CSS variables Toast.Root sets. */
export const ToastRootCssVariables = {
	/**
	 * Indicates the index of the toast in the list.
	 * @type {number}
	 */
	index: "--toast-index",
	/**
	 * Indicates the vertical pixels offset of the toast in the list when expanded.
	 * @type {number}
	 */
	offsetY: "--toast-offset-y",
	/**
	 * Indicates the measured natural height of the toast in pixels.
	 * @type {number}
	 */
	height: "--toast-height",
	/**
	 * Indicates the horizontal swipe movement of the toast.
	 * @type {number}
	 */
	swipeMovementX: "--toast-swipe-movement-x",
	/**
	 * Indicates the vertical swipe movement of the toast.
	 * @type {number}
	 */
	swipeMovementY: "--toast-swipe-movement-y",
} as const;

/** The data attributes Toast.Content renders. */
export const ToastContentDataAttributes = {
	/**
	 * Present when the toast viewport is expanded.
	 * @type {boolean}
	 */
	expanded: "data-expanded",
	/**
	 * Present when the toast is behind the frontmost toast in the stack.
	 * @type {boolean}
	 */
	behind: "data-behind",
} as const;

/** The data attributes Toast.Title renders. */
export const ToastTitleDataAttributes = {
	/** The type of the toast. */
	type: "data-type",
} as const;

/** The data attributes Toast.Description renders. */
export const ToastDescriptionDataAttributes = {
	/** The type of the toast. */
	type: "data-type",
} as const;

/** The data attributes Toast.Close renders. */
export const ToastCloseDataAttributes = {
	/** The type of the toast. */
	type: "data-type",
} as const;

/** The data attributes Toast.Action renders. */
export const ToastActionDataAttributes = {
	/** The type of the toast. */
	type: "data-type",
} as const;

/** The CSS variables Toast.Positioner sets. */
export const ToastPositionerCssVariables = {
	/**
	 * The available width between the anchor and the edge of the viewport.
	 * @type {number}
	 */
	availableWidth: "--available-width",
	/**
	 * The available height between the anchor and the edge of the viewport.
	 * @type {number}
	 */
	availableHeight: "--available-height",
	/**
	 * The anchor's width.
	 * @type {number}
	 */
	anchorWidth: "--anchor-width",
	/**
	 * The anchor's height.
	 * @type {number}
	 */
	anchorHeight: "--anchor-height",
	/**
	 * The coordinates that this element is anchored to. Used for animations and transitions.
	 * @type {string}
	 */
	transformOrigin: "--transform-origin",
} as const;

/** The data attributes Toast.Positioner renders. */
export const ToastPositionerDataAttributes = {
	/** Present when the anchor is hidden. */
	anchorHidden: "data-anchor-hidden",
	/**
	 * Indicates which side the toast is positioned relative to the trigger.
	 * @type {'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'}
	 */
	side: "data-side",
	/**
	 * Indicates how the toast is aligned relative to specified side.
	 * @type {'start' | 'center' | 'end'}
	 */
	align: "data-align",
} as const;

/** The data attributes Toast.Arrow renders. */
export const ToastArrowDataAttributes = {
	/**
	 * Indicates which side the toast is positioned relative to the anchor.
	 * @type {'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'}
	 */
	side: "data-side",
	/**
	 * Indicates how the toast is aligned relative to specified side.
	 * @type {'start' | 'center' | 'end'}
	 */
	align: "data-align",
	/** Present when the toast arrow is uncentered. */
	uncentered: "data-uncentered",
} as const;

/** Toast.Root: the transition status, and `data-swipe-direction` with its value. */
export const toastRootStateMapping: StateAttributesMapping<ToastRootState> = {
	...transitionStatusMapping,
	swipeDirection: (value) => (value ? { [ToastRootDataAttributes.swipeDirection]: value } : null),
};

/** Toast.Positioner: `data-side`, `data-align`, `data-anchor-hidden`. */
export const toastPositionerStateMapping: StateAttributesMapping<ToastPositionerState> = {
	anchorHidden: (value) => (value ? { [ToastPositionerDataAttributes.anchorHidden]: "" } : null),
};

/** Keeps a press on an element inside a toast from starting a swipe. */
export const TOAST_SWIPE_IGNORE_ATTRIBUTE = "data-swipe-ignore";

/** Toast.Arrow: each state field as its default data attribute. */
export const toastArrowStateMapping: StateAttributesMapping<ToastArrowState> = {};
