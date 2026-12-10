import NumberFieldDecrement from "./number-field-decrement.svelte";
import NumberFieldGroup from "./number-field-group.svelte";
import NumberFieldIncrement from "./number-field-increment.svelte";
import NumberFieldInput from "./number-field-input.svelte";
import NumberFieldRoot from "./number-field-root.svelte";
import NumberFieldScrubAreaCursor from "./number-field-scrub-area-cursor.svelte";
import NumberFieldScrubArea from "./number-field-scrub-area.svelte";
import type {
	NumberFieldDecrementProps,
	NumberFieldDecrementState,
	NumberFieldGroupProps,
	NumberFieldGroupState,
	NumberFieldIncrementProps,
	NumberFieldIncrementState,
	NumberFieldInputProps,
	NumberFieldInputState,
	NumberFieldRootChangeEventDetails,
	NumberFieldRootChangeEventReason,
	NumberFieldRootCommitEventDetails,
	NumberFieldRootCommitEventReason,
	NumberFieldRootProps,
	NumberFieldRootState,
	NumberFieldScrubAreaCursorProps,
	NumberFieldScrubAreaCursorState,
	NumberFieldScrubAreaProps,
	NumberFieldScrubAreaState,
} from "./number-field-types.js";

/**
 * Groups all parts of the number field and manages its state. Renders a `<div>` element and a
 * hidden `<input>` beside it.
 */
export const Root = NumberFieldRoot;
export declare namespace Root {
	export type Props = NumberFieldRootProps;
	export type State = NumberFieldRootState;
	export type ChangeEventReason = NumberFieldRootChangeEventReason;
	export type ChangeEventDetails = NumberFieldRootChangeEventDetails;
	export type CommitEventReason = NumberFieldRootCommitEventReason;
	export type CommitEventDetails = NumberFieldRootCommitEventDetails;
}

/** Groups the input with the increment and decrement buttons. Renders a `<div>` element. */
export const Group = NumberFieldGroup;
export declare namespace Group {
	export type Props = NumberFieldGroupProps;
	export type State = NumberFieldGroupState;
}

/** A stepper button that increases the field value when clicked. Renders a `<button>` element. */
export const Increment = NumberFieldIncrement;
export declare namespace Increment {
	export type Props = NumberFieldIncrementProps;
	export type State = NumberFieldIncrementState;
}

/** A stepper button that decreases the field value when clicked. Renders a `<button>` element. */
export const Decrement = NumberFieldDecrement;
export declare namespace Decrement {
	export type Props = NumberFieldDecrementProps;
	export type State = NumberFieldDecrementState;
}

/** The native input control in the number field. Renders an `<input>` element. */
export const Input = NumberFieldInput;
export declare namespace Input {
	export type Props = NumberFieldInputProps;
	export type State = NumberFieldInputState;
}

/**
 * An interactive area where the user can click and drag to change the field value. Renders a
 * `<span>` element.
 */
export const ScrubArea = NumberFieldScrubArea;
export declare namespace ScrubArea {
	export type Props = NumberFieldScrubAreaProps;
	export type State = NumberFieldScrubAreaState;
}

/**
 * A custom element to display instead of the native cursor while using the scrub area. Renders a
 * `<span>` element in the document's body.
 */
export const ScrubAreaCursor = NumberFieldScrubAreaCursor;
export declare namespace ScrubAreaCursor {
	export type Props = NumberFieldScrubAreaCursorProps;
	export type State = NumberFieldScrubAreaCursorState;
}
