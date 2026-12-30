// A popup's styling hooks on Lynx: the classes every popup's parts render, and how
// popup state maps to them.
import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";

import type { StateAttributesMapping } from "../kernel/index.js";
import { transitionStatusMapping } from "../presence/index.js";

/** The classes a popup's Positioner, Popup and Arrow render. */
export const PopupClasses = {
	/** Present when the popup is open. */
	open: "ui-open",
	/** Present when the popup is closed. */
	closed: "ui-closed",
	/** Present when the anchor is hidden. */
	anchorHidden: "ui-anchor-hidden",
	/** Indicates which side the popup is positioned relative to the trigger. */
	side: "ui-side",
	/** Indicates how the popup is aligned relative to the specified side. */
	align: "ui-align",
	/** Present if animations should be instant. */
	instant: "ui-instant",
	/** Present when the arrow cannot be centered on the anchor. */
	uncentered: "ui-uncentered",
} as const;

/** The classes a popup's trigger renders. */
export const PopupTriggerClasses = {
	/** Present when the corresponding popup is open. */
	popupOpen: "ui-popup-open",
	/** Present when the trigger is pressed. */
	pressed: "ui-pressed",
	/** Present when the trigger is disabled. */
	disabled: "ui-disabled",
} as const;

const OPEN = PopupClasses.open;
const CLOSED = PopupClasses.closed;
const ANCHOR_HIDDEN = PopupClasses.anchorHidden;
const POPUP_OPEN = PopupTriggerClasses.popupOpen;
const PRESSED_POPUP_OPEN = `${POPUP_OPEN} ${PopupTriggerClasses.pressed}`;

/** `open` → `data-open` / `data-closed`, `anchorHidden` → `data-anchor-hidden`. */
export const popupStateMapping = {
	open(value: boolean): string {
		return value ? OPEN : CLOSED;
	},
	anchorHidden(value: boolean): string | null {
		return value ? ANCHOR_HIDDEN : null;
	},
} satisfies StateAttributesMapping<{ open: boolean; anchorHidden: boolean }>;

/** {@link popupStateMapping} plus `data-starting-style` / `data-ending-style`. */
export const popupTransitionStateMapping = {
	...popupStateMapping,
	...transitionStatusMapping,
} satisfies StateAttributesMapping<{
	open: boolean;
	anchorHidden: boolean;
	transitionStatus: TransitionStatus;
}>;

/** A trigger's `open` → `data-popup-open` while the popup is open from it. */
export const popupTriggerStateMapping = {
	open(value: boolean): string | null {
		return value ? POPUP_OPEN : null;
	},
} satisfies StateAttributesMapping<{ open: boolean }>;

/** {@link popupTriggerStateMapping} with `data-pressed`, for a trigger whose press opened the popup. */
export const pressedPopupTriggerStateMapping = {
	open(value: boolean): string | null {
		return value ? PRESSED_POPUP_OPEN : null;
	},
} satisfies StateAttributesMapping<{ open: boolean }>;
