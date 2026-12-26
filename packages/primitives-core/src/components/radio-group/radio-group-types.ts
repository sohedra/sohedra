import type { RovingFocus } from "../../foundation/composite/index.js";
import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
	FieldControlLink,
} from "../../foundation/form/index.js";
import type {
	Bound,
	ChangeEventDetails,
	FocusFacts,
	OrderService,
	PlatformTypes,
	REASONS,
	Scheduler,
} from "../../foundation/kernel/index.js";

/** The state of RadioGroup, which its `render` snippet, `class` and `style` receive. */
export interface RadioGroupState extends FieldRootState {
	/** Whether the user should be unable to select a different radio button in the group. */
	readOnly: boolean;
	/** Whether the user must tick a radio button within the group before submitting a form. */
	required: boolean;
}

/** Why the group's value changed. */
export type RadioGroupChangeEventReason = typeof REASONS.none;
export type RadioGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	RadioGroupChangeEventReason | T["reasons"],
	{},
	T
>;

/** The RadioGroup props the store reads. */
export interface RadioGroupStoreProps<T extends PlatformTypes, Value> {
	/** The value of the radio initially selected. */
	readonly defaultValue: Value | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: Value, details: RadioGroupChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the group's radios ignore user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not select another radio. */
	readonly readOnly: boolean | undefined;
	/** Whether a radio must be selected before a form submits. */
	readonly required: boolean | undefined;
	/** The group's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The form that owns the radios' inputs. */
	readonly form: string | undefined;
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
}

/** What a radio group is given once, when it is built. */
export interface RadioGroupStoreDeps<T extends PlatformTypes, Value> {
	/** The `value` binding. */
	readonly value: Bound<Value | null | undefined>;
	/** The field the group is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the group: its legend names the group. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the group is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The platform's document order, which sorts the radios. */
	readonly order: OrderService<T>;
	/**
	 * The platform's focus record and clock, where a blur doesn't say what took the focus: the group
	 * then finds out itself that focus left it.
	 */
	readonly leave?: { readonly focus: FocusFacts<T>; readonly scheduler: Scheduler } | undefined;
}

/** What the group reads of a radio's hidden input when it offers it as the group's input. */
export interface RadioInputView {
	/** Whether the input's radio is checked. */
	readonly checked: boolean;
	/** Whether the input's radio is disabled. */
	readonly disabled: boolean;
}

/** What a group's radios read of it, whatever its value type. */
export interface RadioGroupView<T extends PlatformTypes = PlatformTypes> {
	/** Whether the group ignores user interaction. */
	readonly disabled: boolean;
	/** Whether the user may not select another radio. */
	readonly readOnly: boolean;
	/** Whether a radio must be selected before a form submits. */
	readonly required: boolean;
	/** The submitted name. */
	readonly name: string | undefined;
	/** The `form` attribute of the radios' inputs. */
	readonly form: string | undefined;
	/** The roving tab stop between the radios. */
	readonly roving: RovingFocus<T>;
	/** The group as its field's control. */
	readonly link: FieldControlLink<T>;
	/** The value of the checked radio; `undefined` (or `null`) while none is checked. */
	readonly checkedValue: unknown;
	/** The value a form reset restores. */
	readonly defaultValue: unknown;
	/** Whether the radio that takes focus next selects itself (an arrow key moved focus). */
	readonly selectOnFocus: boolean;
	/** Proposes a new value; returns `false` when it canceled or the binding declined. */
	setValue(next: unknown, details: RadioGroupChangeEventDetails<T>): boolean;
	/** Restores the value a form reset gives. */
	reset(): boolean;
	/** An arrow key went down in the group: the radio it focuses selects itself. */
	arrowKeyDown(): void;
	/** The radio that took focus selected itself. */
	selectedOnFocus(): void;
	/** The labelable the group is in. */
	readonly labelable: LabelableView;
	/** A radio took focus; `release` lets the group's focus go. */
	radioFocused(release: () => void): void;
	/** A radio lost focus: to another in the group, or the group lost it. */
	radioBlurred(): void;
	/** A registered radio was checked, enabled or disabled, or moved. */
	radioChanged(): void;
	/** A radio's hidden input joined the group; returns its removal. */
	addInput(input: T["element"], view: RadioInputView): () => void;
	/** Whether one of the radios is checked: a value that is no radio's checks none. */
	hasCheckedRadio(): boolean;
	/** A radio's hidden input may become the group's input. */
	offerInput(input: T["element"]): void;
}
