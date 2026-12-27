// Toast's styling hooks on Lynx: the classes and CSS variables its parts render, and how state maps
// to the classes. A name that takes a value is the start of its class: `ui-type` is `ui-type-error`.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import { transitionStatusMapping } from "../../foundation/presence/index.js";
import type { ToastRootState } from "./toast-types.js";

/** The classes Toast.Viewport renders. */
export const ToastViewportClasses = {
	/**
	 * Indicates toasts are expanded in the viewport.
	 * @type {boolean}
	 */
	expanded: "ui-expanded",
} as const;

/** The CSS variables Toast.Viewport sets. */
export const ToastViewportCssVariables = {
	/**
	 * Indicates the height of the frontmost toast.
	 * @type {number}
	 */
	frontmostHeight: "--toast-frontmost-height",
} as const;

/** The classes Toast.Root renders. */
export const ToastRootClasses = {
	/** Present when the toast is expanded in the viewport. */
	expanded: "ui-expanded",
	/** Present when the toast was limited because the toast limit was exceeded. */
	limited: "ui-limited",
	/** The type of the toast. */
	type: "ui-type",
	/** Present when the toast is being swiped. */
	swiping: "ui-swiping",
	/**
	 * The direction the toast was swiped.
	 * @type {'up' | 'down' | 'left' | 'right'}
	 */
	swipeDirection: "ui-swipe-direction",
	/** Present when the toast begins animating in. */
	startingStyle: "ui-starting-style",
	/** Present when the toast is animating out. */
	endingStyle: "ui-ending-style",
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
	 * Indicates the horizontal swipe movement of the toast, which follows the finger once a class of its
	 * own uses it in `transform`: Lynx reads no variable in an inline one.
	 * @type {number}
	 */
	swipeMovementX: "--toast-swipe-movement-x",
	/**
	 * Indicates the vertical swipe movement of the toast, for the same `transform`.
	 * @type {number}
	 */
	swipeMovementY: "--toast-swipe-movement-y",
} as const;

/** The classes Toast.Content renders. */
export const ToastContentClasses = {
	/**
	 * Present when the toast viewport is expanded.
	 * @type {boolean}
	 */
	expanded: "ui-expanded",
	/**
	 * Present when the toast is behind the frontmost toast in the stack.
	 * @type {boolean}
	 */
	behind: "ui-behind",
} as const;

/** The classes Toast.Title renders. */
export const ToastTitleClasses = {
	/** The type of the toast. */
	type: "ui-type",
} as const;

/** The classes Toast.Description renders. */
export const ToastDescriptionClasses = {
	/** The type of the toast. */
	type: "ui-type",
} as const;

/** The classes Toast.Close renders. */
export const ToastCloseClasses = {
	/** The type of the toast. */
	type: "ui-type",
} as const;

/** The classes Toast.Action renders. */
export const ToastActionClasses = {
	/** The type of the toast. */
	type: "ui-type",
} as const;

/** The classes Toast.Positioner renders. */
export const ToastPositionerClasses = {
	/** Present when the anchor is hidden. */
	anchorHidden: "ui-anchor-hidden",
	/**
	 * Indicates which side the toast is positioned relative to the trigger.
	 * @type {'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'}
	 */
	side: "ui-side",
	/**
	 * Indicates how the toast is aligned relative to specified side.
	 * @type {'start' | 'center' | 'end'}
	 */
	align: "ui-align",
} as const;

/** The classes Toast.Arrow renders. */
export const ToastArrowClasses = {
	/**
	 * Indicates which side the toast is positioned relative to the anchor.
	 * @type {'top' | 'bottom' | 'left' | 'right' | 'inline-end' | 'inline-start'}
	 */
	side: "ui-side",
	/**
	 * Indicates how the toast is aligned relative to specified side.
	 * @type {'start' | 'center' | 'end'}
	 */
	align: "ui-align",
	/** Present when the toast arrow is uncentered. */
	uncentered: "ui-uncentered",
} as const;

/** Toast.Root state → classes. */
export const toastRootStateMapping: StateAttributesMapping<ToastRootState> = {
	...transitionStatusMapping,
	swipeDirection: (value) => (value ? `${ToastRootClasses.swipeDirection}-${value}` : null),
};
