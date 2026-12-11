import type {
	FieldRootState,
	CheckedControlOwnProps,
	FieldRootView,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	PlatformTypes,
	REASONS,
	Bound,
} from "../../foundation/kernel/index.js";

/** The state of Switch.Root, which its `render` snippet, `class` and `style` receive. */
export interface SwitchRootState extends FieldRootState {
	/** Whether the switch is currently active. */
	checked: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to activate or deactivate the switch. */
	readOnly: boolean;
	/** Whether the user must activate the switch before submitting a form. */
	required: boolean;
}

/** Switch.Thumb's state: the same as the root's. */
export interface SwitchThumbState extends SwitchRootState {}

/** Why the switch changed. */
export type SwitchRootChangeEventReason = typeof REASONS.none;
export type SwitchRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	SwitchRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** The Switch.Root props the store reads. */
export interface SwitchStoreProps<T extends PlatformTypes> extends CheckedControlOwnProps {
	/** Whether the switch is initially on. */
	readonly defaultChecked: boolean | undefined;
	/** Called with a proposed checked state, before it is written. */
	readonly onCheckedChange:
		| ((checked: boolean, details: SwitchRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the switch ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not change the switch. */
	readonly readOnly: boolean | undefined;
	/** Whether the switch must be on before a form submits. */
	readonly required: boolean | undefined;
	/** The switch's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The value a form gets while the switch is off. */
	readonly uncheckedValue: string | undefined;
}

/** What a switch is given once, when it is built. */
export interface SwitchStoreDeps<T extends PlatformTypes> {
	/** The `checked` binding. */
	readonly checked: Bound<boolean | undefined>;
	/** The field the switch is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the switch: disabling it disables the switch. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the switch is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
}
