import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
	TextInputFacts,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformTypes,
	REASONS,
	PlatformEvent,
	TextDirection,
	Bound,
	Platform,
} from "../../foundation/kernel/index.js";
import type { OTPFieldStore } from "./otp-field-store.svelte.js";

/** The state of OTPField.Root, which its `render` snippet, `class` and `style` receive. */
interface OtpFieldRootState extends FieldRootState {
	/** Whether all slots are filled. */
	complete: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** The number of OTP input slots. */
	length: number;
	/** Whether the user should be unable to change the field value. */
	readOnly: boolean;
	/** Whether the user must enter a value before submitting a form. */
	required: boolean;
	/** The OTP value. */
	value: string;
}

/** The state of OTPField.Input: the root's, with the slot's own character and place. */
interface OtpFieldInputState extends Omit<OtpFieldRootState, "filled" | "value"> {
	/** Whether this input contains a character. */
	filled: boolean;
	/** The input index. */
	index: number;
	/** The character rendered in this slot. */
	value: string;
}

// Declared under the check's spelling of the component's name (`OtpField`), exported under its own.
export type { OtpFieldInputState as OTPFieldInputState, OtpFieldRootState as OTPFieldRootState };

/** Why the value changed. */
export type OTPFieldRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.inputPaste
	| typeof REASONS.keyboard;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type OTPFieldRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	OTPFieldRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** Why entered text was rejected: it was typed or pasted. */
export type OTPFieldRootInvalidEventReason = typeof REASONS.inputChange | typeof REASONS.inputPaste;

/** The details of rejected text: a generic event, which can't be canceled. */
export type OTPFieldRootInvalidEventDetails<T extends PlatformTypes> = GenericEventDetails<
	OTPFieldRootInvalidEventReason | T["reasons"],
	{},
	T
>;

/** Why the value became complete: it was typed or pasted. */
export type OTPFieldRootCompleteEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputPaste;

/** The details of a completion: a generic event, which can't be canceled. */
export type OTPFieldRootCompleteEventDetails<T extends PlatformTypes> = GenericEventDetails<
	OTPFieldRootCompleteEventReason | T["reasons"],
	{},
	T
>;

/** The reasons a slot's text entry reports: typing (or autofill) and pasting. */
export type OTPFieldEntryReason = typeof REASONS.inputChange | typeof REASONS.inputPaste;

/** The characters an OTP accepts: digits, letters, both, or anything (`none`). */
export type OTPValidationType = "numeric" | "alpha" | "alphanumeric" | "none";

/** What a validation type checks and asks for. */
export interface OTPValidation {
	/** The `pattern` each slot validates. */
	readonly slotPattern: string;
	/** The `pattern` the whole value validates, for `length` characters. */
	readonly getRootPattern: (length: number) => string;
	/** The characters this validation removes. */
	readonly regexp: RegExp;
	/** The software keyboard to ask for. */
	readonly inputMode: "numeric" | "text";
}

/** A key press in a slot, as the platform reports it. */
export interface OTPKeyFacts {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly altKey: boolean;
	/** Whether the slot's whole text is selected. */
	readonly fullSelection: boolean;
}

/** The slot a key was pressed in and the field around it. */
export interface OTPKeyContext {
	readonly index: number;
	readonly length: number;
	/** The OTP value. */
	readonly value: string;
	readonly rtl: boolean;
	readonly readOnly: boolean;
}

/**
 * What a key does: move focus to a slot (`null`: the key is handled but focus stays), or change
 * the value and then focus a slot.
 */
export type OTPKeyAction =
	| { readonly type: "focus"; readonly index: number | null }
	| { readonly type: "change"; readonly value: string; readonly focus: number };

export type InputChange = typeof REASONS.inputChange;

/**
 * What the platform does with a slot after a text event: show the slot's character again, show
 * it and select it, or keep showing the text being composed (the platform holds it).
 */
export type OTPFieldSlotUpdate = "show" | "select" | "buffer";

/** What text entry reads and calls on its OTP field: `OTPFieldStore` is one. */
export interface OTPFieldTextEntryView<T extends PlatformTypes = PlatformTypes> {
	readonly length: number;
	readonly value: string;
	readonly validationType: OTPValidationType;
	readonly normalizeValue: ((value: string) => string) | undefined;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly interactive: boolean;
	readonly rtl: boolean;
	setValue(next: string, details: OTPFieldRootChangeEventDetails<T>): string | null;
	inputValue(next: string, details: OTPFieldRootChangeEventDetails<T>): string | null;
	reportInvalid(
		raw: string,
		reason: OTPFieldEntryReason,
		event: PlatformEvent<T, OTPFieldEntryReason>,
	): void;
	focusSlot(index: number): void;
	queueFocus(index: number, value: string): void;
}

/** What an OTP field's text entry is given once, when it is built. */
export interface OTPFieldTextEntryDeps<T extends PlatformTypes> {
	/** The OTP field the text is entered into. */
	readonly root: OTPFieldTextEntryView<T>;
}

/** The OTPField.Root props the store reads. The `value` binding is one of the deps. */
export interface OTPFieldStoreProps<T extends PlatformTypes> {
	/** The first slot's id; the others derive theirs from it. */
	readonly id: string | undefined;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: string | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: string, details: OTPFieldRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called with entered text some of whose characters were rejected. */
	readonly onValueInvalid:
		| ((value: string, details: OTPFieldRootInvalidEventDetails<T>) => void)
		| undefined;
	/** Called once typing or pasting completes the value. */
	readonly onValueComplete:
		| ((value: string, details: OTPFieldRootCompleteEventDetails<T>) => void)
		| undefined;
	/** The number of slots. */
	readonly length: number;
	/** Whether a completed value submits the form. */
	readonly autoSubmit: boolean | undefined;
	/** Whether the slots hide their characters. */
	readonly mask: boolean | undefined;
	/** The autocomplete hint of the first slot and the hidden input. */
	readonly autoComplete: string | undefined;
	/** The software keyboard hint as given; the validation type gives the default. */
	readonly inputMode: string | undefined;
	/** The characters the value accepts. */
	readonly validationType: OTPValidationType | undefined;
	/** The user's normalization, after the validation type's filtering. */
	readonly normalizeValue: ((value: string) => string) | undefined;
	/** Whether the field ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user can't change the value. */
	readonly readOnly: boolean | undefined;
	/** Whether a form needs a value. */
	readonly required: boolean | undefined;
	/** The field's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The id of the form the hidden input and the slots belong to. */
	readonly form: string | undefined;
	/** The root's own `aria-labelledby`. */
	readonly ariaLabelledBy: string | undefined;
	/** The text direction the field is in. */
	readonly direction: TextDirection;
}

/** What an OTP field is given once, when it is built. */
export interface OTPFieldStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<string | undefined>;
	/** The field the OTP field is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the OTP field: disabling it disables the OTP field. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the OTP field is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The first slot's id when neither the `id` prop nor the labelable gives one. */
	readonly defaultId: string;
	/** The platform: the slots' order, focus, the leave wait and form submission. */
	readonly platform: Platform<T>;
}

/** The facts a platform passes when a slot loses focus. */
export interface OTPFieldSlotBlurFacts extends TextInputFacts {
	/**
	 * Whether focus moved to an element inside the root (another slot). A platform that cannot tell
	 * leaves it out: the field then waits for a slot to take focus before it counts as left.
	 */
	readonly insideRoot?: boolean | undefined;
}

/** What an OTPField.Input is given once, when it is built. */
export interface OTPFieldInputStoreDeps<T extends PlatformTypes> {
	/** The field the slot belongs to. */
	readonly otpField: OTPFieldStore<T>;
}
