import type { FieldRootState } from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	ClaimSlot,
	PlatformEvent,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { FieldControlState } from "../field/index.js";
import type { PasswordFieldInputRootPort } from "./password-field-input-store.svelte.js";
import type { PasswordFieldToggleIndicatorRootPort } from "./password-field-toggle-indicator-store.svelte.js";
import type { PasswordFieldToggleRootPort } from "./password-field-toggle-store.svelte.js";

/** The state of PasswordField.Root: the field's, with the visibility. */
export interface PasswordFieldRootState extends FieldRootState {
	/** Whether the password is currently revealed as plain text. */
	revealed: boolean;
}

/** The state of PasswordField.Input: Field.Control's, with the visibility. */
export interface PasswordFieldInputState extends FieldControlState {
	/** Whether the password is currently revealed as plain text. */
	revealed: boolean;
}

/** The state of PasswordField.Toggle. */
export interface PasswordFieldToggleState {
	/** Whether the password is currently revealed as plain text. */
	revealed: boolean;
	/** Whether the toggle should ignore user interaction. */
	disabled: boolean;
}

/** The state of PasswordField.ToggleIndicator. */
export interface PasswordFieldToggleIndicatorState {
	/** Whether the password is currently revealed as plain text. */
	revealed: boolean;
	/** Whether the toggle should ignore user interaction. */
	disabled: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the visibility changed: the toggle, a form submit, or a form reset. */
export type PasswordFieldRootChangeEventReason =
	| typeof REASONS.none
	| typeof REASONS.formSubmit
	| typeof REASONS.formReset;
/** The details of a visibility change: why and how, and `cancel()` to refuse it. */
export type PasswordFieldRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	PasswordFieldRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** A password field, as its parts read and drive it. The Root's store implements it. */
export interface PasswordFieldRootView<T extends PlatformTypes>
	extends
		PasswordFieldInputRootPort,
		PasswordFieldToggleRootPort<T>,
		PasswordFieldToggleIndicatorRootPort {
	/** PasswordField.Root's state, which Group renders too. */
	readonly state: PasswordFieldRootState;
	/** The id the input renders with while it is in the document, which the toggle names. */
	readonly inputId: string | undefined;
	/** The slot the input claims with the id it renders with. */
	readonly renderedInputId: ClaimSlot<string>;
	/** The input's form submits: hides the password. */
	formSubmit(event: PlatformEvent<T, typeof REASONS.formSubmit>): boolean;
	/** The input's form resets: restores the visibility the field started with. */
	formReset(event: PlatformEvent<T, typeof REASONS.formReset>): boolean;
}
