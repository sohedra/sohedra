// Focus: a popup's focus decisions: where focus goes on open and returns on close, the guards that carry Tab between a trigger and its portalled popup, and opening a popup on its trigger's keyboard focus.
export {
	type FocusOpenBlur,
	FocusOpenInteraction,
	type FocusOpenInteractionDeps,
	type FocusOpenInteractionProps,
	type FocusOpenTarget,
	type FocusOpenView,
} from "./focus-open-interaction.js";
export {
	type ClosingEvent,
	closeInputType,
	type FocusChoice,
	focusChoice,
	focusedBeforeOpen,
	focusMovedAway,
	type FocusPlace,
	initialFocusTarget,
	returnFocusTarget,
	returnsFocus,
	returnsToHistory,
	type FocusReturnChange,
	suppressesReturnFocus,
} from "./focus-return-rules.js";
export { TriggerFocusGuards } from "./focus-trigger-guards.js";
export type { FocusPopupView } from "./focus-types.js";
