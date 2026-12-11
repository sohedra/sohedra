import type {
	FieldRootState,
	CheckedControlOwnProps,
	FieldRootView,
	FieldItemView,
	LabelableView,
} from "../../foundation/form/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { RadioGroupView } from "../radio-group/index.js";

/** The state of Radio.Root, which its `render` snippet, `class` and `style` receive. */
export interface RadioRootState extends FieldRootState {
	/** Whether the radio button is currently selected. */
	checked: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to select the radio button. */
	readOnly: boolean;
	/** Whether the user must choose a value before submitting a form. */
	required: boolean;
}

/** Radio.Indicator's state: the radio's, and where its transition is. */
export interface RadioIndicatorState extends RadioRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The Radio.Root props the store reads. */
export interface RadioStoreProps<Value> extends CheckedControlOwnProps {
	/** The radio's value in its group. */
	readonly value: Value;
	/** Whether the radio ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not select the radio. */
	readonly readOnly: boolean | undefined;
	/** Whether a value must be chosen before a form submits. */
	readonly required: boolean | undefined;
}

/** What a radio is given once, when it is built. */
export interface RadioStoreDeps<T extends PlatformTypes> {
	/** The field the radio is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The Field.Item the radio is in: disabling it disables the radio. `NULL_FIELD_ITEM` outside one. */
	readonly fieldItem: FieldItemView;
	/** The RadioGroup the radio is in, or `null`. */
	readonly group: RadioGroupView<T> | null;
	/** The labelable the radio is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
}
