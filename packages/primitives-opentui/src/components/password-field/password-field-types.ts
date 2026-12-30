import type {
	PasswordFieldInputState,
	PasswordFieldRootChangeEventDetails as PlatformPasswordFieldRootChangeEventDetails,
	PasswordFieldRootChangeEventReason,
	PasswordFieldRootState,
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleState,
} from "@sohedra/primitives-core/password-field";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type {
	InputChangeEventDetails,
	InputChangeEventReason,
	InputProps,
} from "../input/index.js";

export type {
	PasswordFieldInputState,
	PasswordFieldRootChangeEventReason,
	PasswordFieldRootState,
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleState,
};

/** The details of a visibility change: why and how, and `cancel()` to refuse it. */
export type PasswordFieldRootChangeEventDetails =
	PlatformPasswordFieldRootChangeEventDetails<OpenTUITypes>;

/** The state of PasswordField.Group: the Root's. */
export interface PasswordFieldGroupState extends PasswordFieldRootState {}

/** Why PasswordField.Input's value changed: as Input's. */
export type PasswordFieldInputChangeEventReason = InputChangeEventReason;
/** The details of a PasswordField.Input value change: as Input's. */
export type PasswordFieldInputChangeEventDetails = InputChangeEventDetails;

/** The props of PasswordField.Root. */
export interface PasswordFieldRootProps {
	/**
	 * Whether the password is currently revealed as plain text (`bind:revealed`).
	 *
	 * To render an uncontrolled password field, use the `defaultRevealed` prop instead.
	 */
	revealed?: boolean | undefined;
	/**
	 * Whether the password is initially revealed as plain text.
	 *
	 * To render a controlled password field, use the `revealed` prop instead.
	 * @default false
	 */
	defaultRevealed?: boolean | undefined;
	/**
	 * Callback fired when the password visibility is requested to change. Besides the toggle,
	 * submitting the form around it hides the password (`'form-submit'`), and resetting it restores the
	 * initial visibility (`'form-reset'`). When `revealed` is bound to a value the app holds, a
	 * submit or reset is reported even if the visibility already matches. To prevent either change,
	 * call `eventDetails.cancel()`.
	 */
	onRevealedChange?:
		| ((revealed: boolean, eventDetails: PasswordFieldRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction. Applies to both the input and the
	 * toggle.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** The parts of the password field. */
	children?: Snippet | undefined;
}

/** The props of PasswordField.Group. */
export interface PasswordFieldGroupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	PasswordFieldGroupState
> {}

/** The props of PasswordField.Input. A terminal has no autofill to hint at (`autocomplete`). */
export interface PasswordFieldInputProps
	extends
		Omit<
			SohedraComponentProps<OpenTUIElements["input"], PasswordFieldInputState>,
			"value" | "focusable" | "minLength"
		>,
		Pick<InputProps, "name" | "required" | "value" | "defaultValue" | "onValueChange"> {}

/** The props of PasswordField.Toggle. A terminal has no native button (`nativeButton`). */
export interface PasswordFieldToggleProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	PasswordFieldToggleState
> {
	/**
	 * Whether the toggle should ignore user interaction. Use the `disabled` prop on
	 * `PasswordField.Root` to disable the input as well.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of PasswordField.ToggleIndicator. */
export interface PasswordFieldToggleIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	PasswordFieldToggleIndicatorState
> {
	/**
	 * The password state the indicator renders in. Use `'on'` for the icon shown while the
	 * password is revealed (the toggle is pressed), and `'off'` for the icon shown while it is
	 * hidden. When omitted, the indicator always renders.
	 */
	match?: "on" | "off" | undefined;
}
