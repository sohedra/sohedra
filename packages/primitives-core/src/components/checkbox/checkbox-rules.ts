// The pure decisions of a checkbox's parts.
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { CheckboxIndicatorState, CheckboxRootState } from "./checkbox-types.js";

/** Checkbox.Indicator's state: its checkbox's, and where the indicator's transition is. */
export function checkboxIndicatorState(
	root: CheckboxRootState,
	transitionStatus: TransitionStatus,
): CheckboxIndicatorState {
	return { ...root, transitionStatus };
}
