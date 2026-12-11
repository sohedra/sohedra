import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	ClaimSlot,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
	Bound,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	FieldControlState,
	FieldControlValue,
	FieldControlChangeEventDetails,
} from "../field/index.js";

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
		PasswordFieldInputRootView,
		PasswordFieldToggleRootView<T>,
		PasswordFieldToggleIndicatorRootView {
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

/** The PasswordField.ToggleIndicator props the store reads. */
export interface PasswordFieldToggleIndicatorStoreProps {
	/**
	 * The visibility the indicator shows in: `on` while revealed, `off` while hidden. Without it,
	 * the indicator always shows.
	 */
	readonly match: "on" | "off" | undefined;
}

/** A password field, as its toggle indicator reads it. */
export interface PasswordFieldToggleIndicatorRootView {
	/** Whether the password is revealed as plain text. */
	readonly revealed: boolean;
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean;
}

/** A toggle, as an indicator inside it reads it. */
export interface PasswordFieldToggleIndicatorToggleView {
	/** Whether the toggle ignores user interaction. */
	readonly disabled: boolean;
}

/** What a toggle indicator is given once, when it is built. */
export interface PasswordFieldToggleIndicatorStoreDeps {
	/** The password field the indicator is in. */
	readonly root: PasswordFieldToggleIndicatorRootView;
	/** The toggle the indicator is in, whose disabled state it shows, or `null` outside one. */
	readonly toggle: PasswordFieldToggleIndicatorToggleView | null;
	/** The platform's scheduler, which times the exit. */
	readonly scheduler: Scheduler;
}

/** The PasswordField.Toggle props the store reads. */
export interface PasswordFieldToggleStoreProps {
	/** Whether the toggle ignores user interaction, while the input stays enabled. */
	readonly disabled: boolean | undefined;
}

/** A password field, as its toggle reads and drives it. */
export interface PasswordFieldToggleRootView<T extends PlatformTypes> {
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the password is revealed as plain text. */
	readonly revealed: boolean;
	/** Flips the visibility; `false` when canceled or declined. */
	toggle(event: PlatformEvent<T, typeof REASONS.none>, trigger: T["element"]): boolean;
}

/** What a toggle is given once, when it is built. */
export interface PasswordFieldToggleStoreDeps<T extends PlatformTypes> {
	/** The password field the toggle is in. */
	readonly root: PasswordFieldToggleRootView<T>;
}

/**
 * The PasswordField.Input props the store reads. The `value` binding is one of the deps. `Hint` is
 * the platform's type of autofill hints.
 */
export interface PasswordFieldInputStoreProps<
	T extends PlatformTypes,
	Hint extends string = string,
> {
	/** The `id` prop: wins over the Root's. */
	readonly id: string | undefined;
	/** The input's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: FieldControlValue | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: string, details: FieldControlChangeEventDetails<T>) => void)
		| undefined;
	/** The autofill hint while the password is hidden. */
	readonly autoComplete: Hint | undefined;
}

/** A password field, as its input reads it. */
export interface PasswordFieldInputRootView {
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the password is revealed as plain text. */
	readonly revealed: boolean;
	/** The input's id when neither its own `id` nor its Field gives one. */
	readonly fallbackInputId: string | undefined;
}

/** What a password input is given once, when it is built. */
export interface PasswordFieldInputStoreDeps<T extends PlatformTypes> {
	/** The password field the input is in. */
	readonly root: PasswordFieldInputRootView;
	/** The `value` binding. */
	readonly value: Bound<FieldControlValue | undefined>;
	/** The field the input is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the input: disabling it disables the input. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the input is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/**
	 * Applies pending state to the platform at once (a synchronous flush on the web), so a field
	 * that reads validity from the input sees a change before it validates it.
	 */
	readonly flush?: (() => void) | undefined;
}

/** The PasswordField.Root props the store reads. The `revealed` binding is one of the deps. */
export interface PasswordFieldStoreProps<T extends PlatformTypes> {
	/** Whether the password is initially revealed as plain text. */
	readonly defaultRevealed: boolean | undefined;
	/**
	 * Called with a requested visibility, before it is written: the toggle's, a form submit's or a
	 * form reset's.
	 */
	readonly onRevealedChange:
		| ((revealed: boolean, details: PasswordFieldRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean | undefined;
	/** The `id` prop: the input's id, unless its Field or the Input gives one. */
	readonly id: string | undefined;
}

/** What a password field is given once, when it is built. */
export interface PasswordFieldStoreDeps<T extends PlatformTypes> {
	/** The `revealed` binding. */
	readonly revealed: Bound<boolean | undefined>;
	/** The field the password field is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around it: disabling it disables the field. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the input is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The input's id outside a Field when the `id` prop gives none. */
	readonly defaultId: string;
}
