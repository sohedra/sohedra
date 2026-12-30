// What fields, fieldsets, forms and labelables share with the controls in them, as types.
// Each platform defines the contexts that carry these values; their null values are in
// `form-null.ts`.
import type { ClaimSlot, Emitter, PlatformTypes, Scheduler } from "../kernel/index.js";

/** The Field state every field part and field-aware control adds to its own state. */
export interface FieldRootState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the field has been touched. */
	touched: boolean;
	/** Whether the field value has changed from its initial value. */
	dirty: boolean;
	/** Whether the field is valid. `null` until it has been validated. */
	valid: boolean | null;
	/** Whether the field has a value. */
	filled: boolean;
	/** Whether the field's control is focused. */
	focused: boolean;
}

/** A control as its field sees it. Getters are live; the platform sets `element`. */
export interface FieldControlRegistration<T extends PlatformTypes = PlatformTypes> {
	/** The value the field validates and compares with its baseline. */
	readonly value: unknown;
	/** The control's own name, used when Field.Root has none. */
	readonly name: string | undefined;
	/** Whether the control has a value. */
	readonly filled: boolean;
	/** Whether the control is disabled: a disabled control takes no part in validation. */
	readonly disabled: boolean;
	/** The element a form focuses when the field is its first invalid one. */
	readonly element: T["element"] | null;
	/**
	 * The value a form submits for the field, when it differs from `value` (a checkbox group
	 * submits only the values of its checkboxes the form would include).
	 */
	readonly getFormValue?: (() => unknown) | undefined;
	/**
	 * Whether two values are the same for dirty tracking (a group compares arrays item by item).
	 * Without it, values are compared with `===`.
	 */
	readonly sameValue?: ((a: unknown, b: unknown) => boolean) | undefined;
	/**
	 * Whether the field registers with its form while this control is active (validated and
	 * focused on submit, part of the form's values).
	 * @default true
	 */
	readonly formField?: boolean | undefined;
}

/** A native input a control registers with its field. */
export interface InputRegistration<T extends PlatformTypes = PlatformTypes> {
	/** The value the input stands for in a group. */
	readonly value?: string | undefined;
	/** The element to focus for the input (the visible control the hidden input mirrors). */
	readonly control?: T["element"] | null | undefined;
	/** Whether it is disabled, on a platform whose elements don't say so. Read live, as all below. */
	readonly disabled?: boolean | undefined;
	/** Whether it is on, for a checked control there: a form submits only one that is. */
	readonly checked?: boolean | undefined;
	/** Whether it is required and has no value, there. */
	readonly missing?: boolean | undefined;
	/** The rule its value breaks, there: `patternMismatch` for a code with characters missing. */
	readonly mismatch?: ValidityFlag | undefined;
}

/**
 * The facts a platform passes with a text event, so every text control's intents read them the
 * same way. A clipboard the platform cannot read is passed as `null`, apart from an empty paste.
 */
export interface TextInputFacts {
	/** Whether a handler that ran before the control's own prevented the event's default. */
	readonly prevented: boolean;
	/** Whether the text belongs to a composition the input method has not finished. */
	readonly composing?: boolean | undefined;
}

/** What field parts and field-aware controls read from their Field.Root. */
export interface FieldRootView<T extends PlatformTypes = PlatformTypes> {
	/** `true` for the null field a control sees outside `Field.Root`. */
	readonly isNull: boolean;
	/** The field's scheduler, for the timing of its parts. */
	readonly scheduler: Scheduler;
	readonly disabled: boolean;
	readonly name: string | undefined;
	readonly state: Readonly<FieldRootState>;
	/** App-controlled invalidity: the `invalid` prop or a form error. */
	readonly invalid: boolean;
	readonly validityData: FieldValidityData;
	readonly validationMode: FormValidationMode;
	readonly form: FormView<T>;
	/**
	 * Attaches the field's control. The newest attachment owns the field; a release only detaches
	 * while `token` still owns it. Returns the release function.
	 */
	registerControl(token: object, control: FieldControlRegistration<T>): () => void;
	/**
	 * Registers a native input of the control `owner` (its attachment token); while that control is
	 * active, the input's validity represents the field. A group registers its inputs under its own
	 * token, each with its value and focus target. Returns the unregister function.
	 */
	registerInput(
		owner: object,
		input: T["element"],
		registration?: InputRegistration<T>,
	): () => void;
	/**
	 * The focus target of the input whose validity represents the field, or `null`.
	 */
	inputControl(): T["element"] | null;
	/** The values of the inputs `owner` registered that a form would submit now. */
	submittedInputValues(owner: object): ReadonlySet<string>;
	setTouched(touched: boolean): void;
	/** Marks the field focused by `owner` (a control). */
	focus(owner: object): void;
	/** Clears the focused state if `owner` holds it. */
	blur(owner: object): void;
	/**
	 * The control's value changed: updates dirty and, with `validate`, clears its form error and
	 * runs change validation.
	 */
	valueChanged(value: unknown, validate: boolean): void;
	/** Validates `value` now. */
	commit(value: unknown): Promise<void>;
	/**
	 * Whether a value change validates now: in `onChange` mode, or in `onSubmit` mode after the
	 * form was submitted.
	 */
	shouldValidateOnChange(): boolean;
	/** A native form reset restored the control to `value`. */
	reset(value: unknown): void;
}

/** What a Field and a nested Fieldset.Root read from their Fieldset.Root. */
export interface FieldsetView {
	/** `true` for the null fieldset seen outside any Fieldset.Root. */
	readonly isNull: boolean;
	readonly disabled: boolean;
	/** The id of the fieldset's legend, once one has mounted (a group control names itself with it). */
	readonly legendId?: string | undefined;
}

/** What labels, descriptions and controls read from their Field.Item. */
export interface FieldItemView {
	readonly disabled: boolean;
}

/** Determines when a field validates. */
export type FormValidationMode = "onSubmit" | "onBlur" | "onChange";

/** Errors keyed by field name, as `Form`'s `errors` prop takes them. */
export type FormErrors = Record<string, string | string[]>;

/** The values of a form's named fields, keyed by name. */
export type FormValues = Record<string, unknown>;

/** A field as a form sees it. Its getters are live. */
export interface FormField<T extends PlatformTypes = PlatformTypes> {
	readonly name: string | undefined;
	/** The field's validity combined with its external invalid state. */
	readonly combinedValidityData: FieldValidityData;
	/** The element a form focuses when the field is the first invalid one. */
	readonly controlElement: T["element"] | null;
	/** Validates synchronously as far as the validator is synchronous. */
	validate(): void;
	getValue(): unknown;
	/**
	 * Whether the field takes part in a submit now: a field whose inputs the platform bars (a
	 * disabled native fieldset) is neither validated nor submitted.
	 * @default true
	 */
	isSubmittable?(): boolean;
}

/** What a form tells its controls. */
export type FormEventMap = {
	/** A submit was asked for, by this event of the platform; the form isn't validated yet. */
	submit: unknown;
	/** Every control goes back to its default. */
	reset: undefined;
};

/** The registered inputs of a field's active control, in registration order. */
export type RegisteredInputs = Iterable<readonly [input: object, registration: InputRegistration]>;

/**
 * What a field reads from its form. `Form` provides a store implementing it; outside a
 * `Form` (including inside a plain `<form>`), fields read the null form.
 */
export interface FormView<T extends PlatformTypes = PlatformTypes> {
	/** `true` for the null form a field sees outside `Form`. */
	readonly isNull: boolean;
	readonly errors: FormErrors;
	readonly validationMode: FormValidationMode;
	/** How many times the form was submitted (read at call time, not tracked). */
	readonly submitCount: number;
	/** The form element, once mounted. */
	readonly element: T["element"] | null;
	/** Removes the form error for `name`. */
	clearErrors(name: string | undefined): void;
	/** A field's value changed; `focused` says whether its control had focus. */
	valueChanged(change: { readonly focused: boolean }): void;
	/** Registers a field while it has an enabled control. Returns the unregister function. */
	registerField(field: FormField<T>): () => void;
	/** The current values of the registered named fields (a validator's second argument). */
	getValues(): FormValues;
	/**
	 * Submits the form as a submit button does, on a platform without native submission; `event` is
	 * what asked for it.
	 */
	requestSubmit(event: unknown): void;
	/**
	 * Submits the form for a key in one of its controls, as a browser does for Enter: not while the
	 * first submit button in it is disabled.
	 */
	submitOnKey(event: unknown): void;
	/** A submit button in the form, for `submitOnKey`. Returns its release. */
	registerSubmitButton(button: T["element"], isDisabled: () => boolean): () => void;
	/** Puts every control back to its default, on a platform without native resets. */
	reset(): void;
	/** Tells the controls of a `requestSubmit()` and a `reset()`. */
	readonly events: Pick<Emitter<FormEventMap>, "on">;
}

/** What a press on a control's label does; `event` is the platform's own. */
export type LabelPress = (event: unknown) => void;

/**
 * A labelable (Field.Root, Field.Item): the id of the control its label points at, the
 * label's id, and the ids of the messages that describe the control.
 */
export interface LabelableView {
	/** `true` for the null labelable a control sees outside Field.Root and Field.Item. */
	readonly isNull: boolean;
	/**
	 * The `id` of the labelable element. `null` makes the label omit `for` (the control is named
	 * through `aria-labelledby`).
	 */
	readonly controlId: string | null | undefined;
	/** The `id` of the label. */
	readonly labelId: string | undefined;
	/** The ids of the elements that describe the control. */
	readonly messageIds: readonly string[];
	registerControlId(source: symbol, id: string | null | undefined): void;
	resetControlId(): void;
	/** Where a label (Field.Label, a control's own label part) claims its id. */
	readonly labelClaim: ClaimSlot<string>;
	/** Where a Field.Description claims its id. */
	readonly descriptionClaim: ClaimSlot<string>;
	/** Where a Field.Error claims its id while it shows. */
	readonly errorClaim: ClaimSlot<string>;
	/**
	 * Where a control claims what a press on its label does, on a platform whose labels don't point at
	 * their control: a checked control is pressed, a text field takes focus.
	 */
	readonly pressClaim: ClaimSlot<LabelPress>;
	/** The label was pressed: `event` is the platform's own. */
	press(event: unknown): void;
	/** Adds a describing message id. Returns the removal function. */
	addMessageId(id: string): () => void;
	/** `aria-describedby` for the control: `external` ids, then the parent's and this labelable's. */
	describedBy(external: string | undefined | null): string | undefined;
}

/** A native `ValidityState` as plain data, with `valid` `null` until the field is validated. */
export interface FieldValidityFlags {
	badInput: boolean;
	customError: boolean;
	patternMismatch: boolean;
	rangeOverflow: boolean;
	rangeUnderflow: boolean;
	stepMismatch: boolean;
	tooLong: boolean;
	tooShort: boolean;
	typeMismatch: boolean;
	valueMissing: boolean;
	valid: boolean | null;
}

/** A `ValidityState` flag other than `valid`. */
export type ValidityFlag = Exclude<keyof FieldValidityFlags, "valid">;

export interface FieldValidityData {
	state: FieldValidityFlags;
	error: string;
	errors: string[];
	value: unknown;
	initialValue: unknown;
}

/**
 * What the platform reports about the control that represents a field: a native input's
 * `validity`, `validationMessage` and `willValidate`. Read by the platform after the pending
 * updates are flushed, so core never touches the element.
 */
export interface NativeValidity {
	readonly state: Readonly<Record<keyof FieldValidityFlags, boolean>>;
	readonly message: string;
	readonly willValidate: boolean;
}

/** The field's view of its controls' native validity, supplied by the platform. */
export interface ValiditySource {
	/** The representative input's validity, or `null` when the field has no eligible input. */
	read(): NativeValidity | null;
	/**
	 * Installs `message` as the representative input's custom validity, remembering a custom
	 * message it displaced.
	 */
	setCustomError(message: string): void;
	/** Withdraws the message installed by `setCustomError`, restoring the one it displaced. */
	clearCustomError(): void;
	/** The input whose validity represents the field, or `null` (one of the registered inputs). */
	representative?(): object | null;
	/** Whether a form would submit `input` now (a registered input, e.g. checked and enabled). */
	isSubmittable?(input: object): boolean;
	/**
	 * Whether the platform bars every input of the field now, for a reason the field doesn't know
	 * (a disabled native fieldset around it).
	 */
	isDisabled?(): boolean;
}

/** What a control's id in its labelable reads of the control, from its props function. */
export interface LabelableControlIdProps {
	/**
	 * The control's own `id`. `null` registers no id, so the labelable's label omits `for` (a group
	 * named through `aria-labelledby`).
	 */
	readonly id: string | null | undefined;
	/**
	 * Whether the control owns its labelable's label association.
	 * @default true
	 */
	readonly enabled?: boolean | undefined;
}

/** What a control's id in its labelable is given once. */
export interface LabelableControlIdDeps {
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The id when neither the control nor its labelable gives one. */
	readonly defaultId: string;
}

/** What a control's labels read of the control, from its props function. */
export interface ControlLabelsProps {
	/** The control's own `aria-labelledby`. */
	readonly explicit: string | undefined;
	/** The id of a `Field.Label`, when the control is in a labelable. */
	readonly labelId: string | undefined;
	/** The control's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label: string | undefined;
	/** Whether to fall back to a native `<label>` associated with `sourceId`'s element. */
	readonly enableFallback: boolean;
	/** The id of the element native labels associate with (a hidden input). */
	readonly sourceId: string | undefined;
}

/** What a field-aware control's link reads of it, from its props function. */
export interface FieldControlLinkProps<T extends PlatformTypes = PlatformTypes> {
	/** The value the field validates and compares with its baseline. */
	readonly value: unknown;
	/** The control's own name. */
	readonly name: string | undefined;
	/** Whether the control holds a value. */
	readonly filled: boolean;
	/** The control's effective disabled state (its field's or its own). */
	readonly disabled: boolean;
	/**
	 * The element a form focuses, for a control whose focus target isn't its own element (a group
	 * focuses one of its inputs' controls). Without it, the attached element.
	 */
	readonly getElement?: (() => T["element"] | null) | undefined;
	/** See {@link FieldControlRegistration.getFormValue}. */
	readonly getFormValue?: (() => unknown) | undefined;
	/** See {@link FieldControlRegistration.sameValue}. */
	readonly sameValue?: ((a: unknown, b: unknown) => boolean) | undefined;
	/** See {@link FieldControlRegistration.formField}. */
	readonly formField?: boolean | undefined;
}

/**
 * The token a field's focused state is held by: a control's link, or a part that shares one (each
 * of a slider's thumbs, each OTP slot), whose own `disabled` keeps it from taking the state.
 */
export interface FocusHolder {
	readonly disabled?: boolean | undefined;
}

/** The props a checked control's root documents for its labels and id. */
export interface CheckedControlOwnProps {
	/** The `id` prop: the labelable control's id, unless its labelable gives one. */
	readonly id?: string | undefined;
	/** Whether the visible element is a native button, and so the labelable control itself. */
	readonly nativeButton?: boolean | undefined;
	/** The ids of the elements the user names the control with (web: `aria-labelledby`). */
	readonly labelledBy?: string | null | undefined;
	/** The user's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label?: string | null | undefined;
}

/** What the block reads of its control, live. */
export interface CheckedControlProps extends CheckedControlOwnProps {
	/** Whether the control is checked: its field's value, and whether it is filled. */
	readonly checked: boolean;
	/** Whether the control is disabled. */
	readonly disabled: boolean;
	/** The control's own name, which its field reads when it has none. */
	readonly name: string | undefined;
	/**
	 * Whether the control registers its id with its labelable.
	 * @default true
	 */
	readonly ownsControlId?: boolean | undefined;
}

/** What the block is given once. */
export interface CheckedControlDeps<T extends PlatformTypes> {
	/** The field the control is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The labelable the control is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
	/** Whether the control itself is its field's control (in a group, the group is). */
	readonly linksField: boolean;
}

/** What a labelable is given once, when it is built. */
export interface LabelableStoreDeps {
	/** The id a control gets until one registers its own. */
	readonly defaultId: string;
	/** The enclosing labelable: `NULL_LABELABLE` outside one. */
	readonly parent: LabelableView;
	/**
	 * The ids its label, its first description and its first error take, which the labelable names
	 * from the server render on. Without them, only what the parts claim once mounted.
	 */
	readonly reserved?: {
		readonly label: string;
		readonly description: string;
		readonly error: string;
	};
	/** Whether it names a description and an error before their parts render, after the control. */
	readonly expects?: { readonly description: () => boolean; readonly error: () => boolean };
}
