import PasswordFieldGroup from "./password-field-group.svelte";
import PasswordFieldInput from "./password-field-input.svelte";
import PasswordFieldRoot from "./password-field-root.svelte";
import PasswordFieldToggleIndicator from "./password-field-toggle-indicator.svelte";
import PasswordFieldToggle from "./password-field-toggle.svelte";
import type {
	PasswordFieldGroupProps,
	PasswordFieldGroupState,
	PasswordFieldInputChangeEventDetails,
	PasswordFieldInputChangeEventReason,
	PasswordFieldInputProps,
	PasswordFieldInputState,
	PasswordFieldRootChangeEventDetails,
	PasswordFieldRootChangeEventReason,
	PasswordFieldRootProps,
	PasswordFieldRootState,
	PasswordFieldToggleIndicatorProps,
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleProps,
	PasswordFieldToggleState,
} from "./password-field-types.js";

/**
 * Provides the password visibility and the input's id to the other parts. Doesn't render its own
 * HTML element.
 */
export const Root = PasswordFieldRoot;
export declare namespace Root {
	export type Props = PasswordFieldRootProps;
	export type State = PasswordFieldRootState;
	export type ChangeEventReason = PasswordFieldRootChangeEventReason;
	export type ChangeEventDetails = PasswordFieldRootChangeEventDetails;
}

/** Groups the password input and its visibility toggle. Renders a `<div>` element. */
export const Group = PasswordFieldGroup;
export declare namespace Group {
	export type Props = PasswordFieldGroupProps;
	export type State = PasswordFieldGroupState;
}

/**
 * The password input. Renders an `<input>` element. It turns `autocomplete` off while revealed,
 * so browsers don't save the password to autofill history.
 */
export const Input = PasswordFieldInput;
export declare namespace Input {
	export type Props = PasswordFieldInputProps;
	export type State = PasswordFieldInputState;
	export type ChangeEventReason = PasswordFieldInputChangeEventReason;
	export type ChangeEventDetails = PasswordFieldInputChangeEventDetails;
}

/** A button that toggles the password's visibility. Renders a `<button>` element. */
export const Toggle = PasswordFieldToggle;
export declare namespace Toggle {
	export type Props = PasswordFieldToggleProps;
	export type State = PasswordFieldToggleState;
}

/**
 * Indicates whether the password is revealed or hidden. Renders a `<span>` element that is hidden
 * from assistive technology.
 */
export const ToggleIndicator = PasswordFieldToggleIndicator;
export declare namespace ToggleIndicator {
	export type Props = PasswordFieldToggleIndicatorProps;
	export type State = PasswordFieldToggleIndicatorState;
}
