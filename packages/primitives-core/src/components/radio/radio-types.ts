import type { FieldRootState } from "../../foundation/form/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The state of Radio.Root, which its `render` snippet, `class` and `style` receive. */
export interface RadioRootState extends FieldRootState {
	/** Whether the radio button is currently selected. */
	checked: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to select the radio button. */
	readOnly: boolean;
	/** Whether the user must choose a value before submitting a form. */
	required: boolean;
}

/** Radio.Indicator's state: the radio's, and where its transition is. */
export interface RadioIndicatorState extends RadioRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}
