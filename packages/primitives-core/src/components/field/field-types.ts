import type {
	FieldRootState,
	FieldValidityData,
	FormValues,
	FieldRootView,
	FieldsetView,
	LabelableView,
	TextInputFacts,
	ValidityFlag,
	FormValidationMode,
	ValiditySource,
	FormView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Bound,
	Platform,
	Scheduler,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** A validator's result: messages, or nothing for a valid value. */
export type FieldValidateResult = string | string[] | null | void;

/** Field.Root's `validate` prop. */
export type FieldValidate = (
	value: unknown,
	formValues: FormValues,
) => FieldValidateResult | Promise<FieldValidateResult>;

/** A text control's value. `null` clears it; `undefined` leaves it uncontrolled. */
export type FieldControlValue = string | number | null;

/** Why Field.Control's value changed. */
export type FieldControlChangeEventReason = typeof REASONS.none;
/** The details of a Field.Control value change: why and how, and `cancel()` to refuse it. */
export type FieldControlChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	FieldControlChangeEventReason | T["reasons"],
	{},
	T
>;

/** The state of Field.Label: the field's, disabled also by its Field.Item. */
export interface FieldLabelState extends FieldRootState {}

/** The state of Field.Description: the field's, disabled also by its Field.Item. */
export interface FieldDescriptionState extends FieldRootState {}

/** The state of Field.Control: the field's, disabled also by its own prop. */
export interface FieldControlState extends FieldRootState {}

/** The state of Field.Error: the field's, and where its enter or exit transition is. */
export interface FieldErrorState extends FieldRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The message(s) an error shows: a string, or a list for several messages. */
export type FieldErrorMessage = string | string[] | null;

/**
 * One message Field.Error's `errors` takes: a string, or an object with a `message`, the shape form
 * libraries give. An empty or missing message is skipped.
 */
export type FieldErrorEntry = string | { readonly message?: string | undefined } | undefined;

/** The state of Field.Item: the field's, disabled also by its own prop. */
export interface FieldItemState extends FieldRootState {}

/** What Field.Validity's `children` receive: the field's validity, combined with its errors. */
export interface FieldValidityState extends Omit<FieldValidityData, "state"> {
	/** The validity state. */
	validity: FieldValidityData["state"];
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The Field.Control props the store reads. The `value` binding is one of the deps. */
export interface FieldControlStoreProps<T extends PlatformTypes> {
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: FieldControlValue | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: string, details: FieldControlChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the control ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The control's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The `id` prop: the control's id, unless its labelable gives one. */
	readonly id?: string | undefined;
	/**
	 * Whether input whose text equals the value is no change: a platform that reports a value
	 * written to the control back as input needs it, and the web sets it too, since a native change
	 * for unchanged text isn't reported.
	 * @default false
	 */
	readonly echoesWrites?: boolean | undefined;
}

/** What a text control is given once, when it is built. */
export interface FieldControlStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<FieldControlValue | undefined>;
	/** The field the control is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the control: disabling it disables the control. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the control is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The control's id when neither the `id` prop nor the labelable gives one. */
	readonly defaultId?: string | undefined;
	/**
	 * Applies pending state to the platform at once (a synchronous flush on the web), so a field
	 * that reads validity from the control sees a change before it validates it.
	 * @default a function that does nothing
	 */
	readonly flush?: (() => void) | undefined;
}

/** The facts a platform passes with Enter (a return key that confirms the text). */
export interface FieldControlEnterFacts<T extends PlatformTypes> extends TextInputFacts {
	/** The form the control submits on Enter, or `null` when it submits none. */
	readonly form: T["element"] | null;
}

/** The Field.Error props the store reads. */
export interface FieldErrorStoreProps {
	/** When the error shows: always (`true`), for one validity flag, or whenever invalid. */
	readonly match: boolean | ValidityFlag | undefined;
	/**
	 * Messages from outside the field. When given, the error shows them while there is at least one
	 * and the field is enabled, and `match` is ignored.
	 */
	readonly errors?: readonly FieldErrorEntry[] | undefined;
}

/** What an error is given once, when it is built. */
export interface FieldErrorStoreDeps<T extends PlatformTypes> {
	/** The field the error belongs to. */
	readonly field: FieldRootView<T>;
	/** The platform: its scheduler times the presence. */
	readonly platform: Platform<T>;
}

/** The Field.Item props the store reads. */
export interface FieldItemStoreProps {
	/** Whether the item's control ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What an item is given once, when it is built. */
export interface FieldItemStoreDeps<T extends PlatformTypes> {
	/** The field the item belongs to. */
	readonly field: FieldRootView<T>;
}

/** What a field's validation reads of its field and writes back. Getters are read at call time. */
export interface FieldValidationView {
	/**
	 * The field's combined validity (`invalid` prop, form errors, disabled included). It follows
	 * what `publish` last published: revalidation runs only while it is `false`.
	 */
	readonly valid: boolean | null;
	/** When the field validates. */
	readonly validationMode: FormValidationMode;
	/** How long a change waits before it validates in `onChange` mode, in milliseconds. */
	readonly validationDebounceTime: number;
	/** Whether the value was ever changed or validated on request (enables `valueMissing`). */
	readonly markedDirty: boolean;
	/** The validity last published. */
	readonly validityData: FieldValidityData;
	/** The native validity of the field's inputs, read through the platform. */
	readonly validitySource: ValiditySource;
	/** Whether a value change validates now. */
	shouldValidateOnChange(): boolean;
	/** Runs the user's `validate`. */
	runValidate(
		value: unknown,
	): FieldValidateResult | PromiseLike<FieldValidateResult> | Promise<FieldValidateResult>;
	/** Takes a validation's result. */
	publish(data: FieldValidityData): void;
}

/** What a field's validation is given once. */
export interface FieldValidationDeps {
	/** The field it validates. */
	readonly field: FieldValidationView;
	/** The platform's clock, for the debounce. */
	readonly scheduler: Scheduler;
}

/** The Field.Root props the store reads. */
export interface FieldStoreProps {
	/** Whether the field ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The field's name in its form. */
	readonly name: string | undefined;
	/** The custom validator. */
	readonly validate: FieldValidate | undefined;
	/** When the field validates; the form's mode when not set. */
	readonly validationMode: FormValidationMode | undefined;
	/** How long a change waits before it validates in `onChange` mode, in milliseconds. */
	readonly validationDebounceTime: number | undefined;
	/** Whether the app marks the field invalid. */
	readonly invalid: boolean | undefined;
	/** The app's dirty state, when it controls it. */
	readonly dirty: boolean | undefined;
	/** The app's touched state, when it controls it. */
	readonly touched: boolean | undefined;
}

/** What a field is given once, when it is built. */
export interface FieldStoreDeps<T extends PlatformTypes> {
	/** The enclosing fieldset: `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The enclosing form: `NULL_FORM` outside one. */
	readonly form: FormView<T>;
	/** Reads the native validity of {@link FieldStore.inputs}: supplied by the platform. */
	readonly validitySource: ValiditySource;
	/** The platform: its scheduler times the debounce. */
	readonly platform: Platform<T>;
}

/** What a Field.Validity is given once, when it is built. */
export interface FieldValidityStoreDeps<T extends PlatformTypes> {
	/** The field whose validity it shows. */
	readonly field: FieldRootView<T>;
	/** The platform: its scheduler times the presence. */
	readonly platform: Platform<T>;
}
