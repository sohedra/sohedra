import type {
	PasswordFieldInputState,
	PasswordFieldRootChangeEventDetails as PlatformPasswordFieldRootChangeEventDetails,
	PasswordFieldRootChangeEventReason,
	PasswordFieldRootState,
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleState,
} from "@sohedra/primitives-core/password-field";
import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements";

import type {
	NativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";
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
	PlatformPasswordFieldRootChangeEventDetails<WebTypes>;

/** The state of PasswordField.Group: the Root's. */
export interface PasswordFieldGroupState extends PasswordFieldRootState {}

/** Why PasswordField.Input's value changed: as Input's. */
export type PasswordFieldInputChangeEventReason = InputChangeEventReason;
/** The details of a PasswordField.Input value change: as Input's. */
export type PasswordFieldInputChangeEventDetails = InputChangeEventDetails;

/** The props of PasswordField.Root. */
export interface PasswordFieldRootProps {
	/** The id of the input element. */
	id?: string | undefined;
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
	 * submitting the owning form hides the password (`'form-submit'`), and resetting it restores the
	 * initial visibility (`'form-reset'`). When `revealed` is bound to a value the app holds, a
	 * submit or reset is reported even if the visibility already matches.
	 * To submit from code, call `form.requestSubmit()`: `form.submit()` fires no `submit` event, so
	 * the password stays revealed. To prevent either change, call `eventDetails.cancel()`. Calling
	 * `preventDefault()` on the form's event only cancels what the browser does, such as resetting
	 * the values.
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
	HTMLAttributes<HTMLDivElement>,
	PasswordFieldGroupState,
	HTMLDivElement
> {}

/** The props of PasswordField.Input. */
export interface PasswordFieldInputProps
	extends
		Omit<
			SohedraComponentProps<HTMLInputAttributes, PasswordFieldInputState>,
			"type" | "disabled" | "value" | "defaultValue" | "bind:value" | "autocomplete"
		>,
		Pick<InputProps, "value" | "defaultValue" | "onValueChange"> {
	/**
	 * The id of the input element. The toggle's `aria-controls` follows it once the input mounts.
	 * To point it at the input in server-rendered markup, set `id` on `PasswordField.Root` instead.
	 * Inside a Field, the Field's id is used until hydration.
	 */
	id?: string | undefined;
	/**
	 * The browser autofill hint for the input. Use `'new-password'` on sign-up or change-password
	 * forms so browsers and password managers offer to generate one. While the password is
	 * revealed, the input renders `autocomplete="off"` instead. Set it here rather than on a
	 * `render` snippet's element, whose attributes take precedence.
	 * @default 'current-password'
	 */
	autocomplete?: HTMLInputAttributes["autocomplete"] | undefined;
}

/** The props of PasswordField.Toggle. */
export interface PasswordFieldToggleProps
	extends
		NativeButtonProps,
		Omit<
			SohedraComponentProps<HTMLButtonAttributes, PasswordFieldToggleState, HTMLElement>,
			"type" | "disabled"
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
	HTMLAttributes<HTMLSpanElement>,
	PasswordFieldToggleIndicatorState,
	HTMLSpanElement
> {
	/**
	 * The password state the indicator renders in. Use `'on'` for the icon shown while the
	 * password is revealed (the toggle is pressed), and `'off'` for the icon shown while it is
	 * hidden. When omitted, the indicator always renders.
	 */
	match?: "on" | "off" | undefined;
}
