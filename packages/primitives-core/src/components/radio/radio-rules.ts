// The pure decisions of a radio's parts.
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { RadioIndicatorState, RadioRootState } from "./radio-types.js";

/** Radio.Indicator's state: its radio's, and where the indicator's transition is. */
export function radioIndicatorState(
	root: RadioRootState,
	transitionStatus: TransitionStatus,
): RadioIndicatorState {
	return { ...root, transitionStatus };
}
