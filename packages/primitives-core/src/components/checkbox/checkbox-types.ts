import type {
	FieldRootState,
	CheckedControlOwnProps,
	FieldRootView,
	FieldsetView,
	FieldItemView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Bound,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { CheckboxGroupStore } from "../checkbox-group/index.js";

/** The state of Checkbox.Root, which its `render` snippet, `class` and `style` receive. */
export interface CheckboxRootState extends FieldRootState {
	/** Whether the checkbox is currently ticked. */
	checked: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to tick or untick the checkbox. */
	readOnly: boolean;
	/** Whether the user must tick the checkbox before submitting a form. */
	required: boolean;
	/** Whether the checkbox is in a mixed state: neither ticked, nor unticked. */
	indeterminate: boolean;
}

/** Checkbox.Indicator's state: the checkbox's, and where its transition is. */
export interface CheckboxIndicatorState extends CheckboxRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the checkbox changed. */
export type CheckboxRootChangeEventReason = typeof REASONS.none;
export type CheckboxRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CheckboxRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** The Checkbox.Root props the store reads. */
export interface CheckboxStoreProps<T extends PlatformTypes> extends CheckedControlOwnProps {
	/** Whether the checkbox is initially ticked. */
	readonly defaultChecked: boolean | undefined;
	/** Called with a proposed checked state, before it is written. */
	readonly onCheckedChange:
		| ((checked: boolean, details: CheckboxRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the checkbox ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not tick or untick the checkbox. */
	readonly readOnly: boolean | undefined;
	/** Whether the checkbox must be ticked before a form submits. */
	readonly required: boolean | undefined;
	/** Whether the checkbox shows the mixed state. */
	readonly indeterminate: boolean | undefined;
	/** The checkbox's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The checkbox's value: what it submits, and what identifies it in a group. */
	readonly value: string | undefined;
	/** Whether the checkbox is its group's parent checkbox. */
	readonly parent: boolean | undefined;
	/** The value a form gets while the checkbox is unticked. */
	readonly uncheckedValue: string | undefined;
}

/** What a checkbox is given once, when it is built. */
export interface CheckboxStoreDeps<T extends PlatformTypes> {
	/** The `checked` binding. */
	readonly checked: Bound<boolean | undefined>;
	/** The field the checkbox is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the checkbox: disabling it disables the checkbox. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The Field.Item the checkbox is in: disabling it disables the checkbox. `NULL_FIELD_ITEM` outside one. */
	readonly fieldItem: FieldItemView;
	/** The CheckboxGroup the checkbox is in, or `null`. */
	readonly group: CheckboxGroupStore<T> | null;
	/** The labelable the checkbox is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
}
