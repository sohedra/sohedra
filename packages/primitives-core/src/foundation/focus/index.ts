// Focus: a popup's focus decisions: where focus goes on open and returns on close, the guards that carry Tab between a trigger and its portalled popup, and opening a popup on its trigger's keyboard focus.
export { FocusOpening } from "./focus-opening.js";
export { PopupFocus } from "./focus-popup.js";
export {
	closeInputType,
	focusChoice,
	focusedBeforeOpen,
	focusMovedAway,
	initialFocusTarget,
	returnFocusTarget,
	returnsFocus,
	returnsToHistory,
	suppressesReturnFocus,
} from "./focus-return-rules.js";
export { TriggerFocusGuards } from "./focus-trigger-guards.js";
export type {
	FocusPopupView,
	FocusOpeningDeps,
	FocusOpeningProps,
	FocusOpenTarget,
	FocusOpenView,
	ClosingEvent,
	FocusChoice,
	FocusPlace,
	FocusReturnChange,
	PopupFocusDeps,
	PopupFocusFacts,
	PopupFocusProps,
	PopupFocusView,
} from "./focus-types.js";
