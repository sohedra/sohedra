import type {
	FieldRootState,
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

/** The state of CheckboxGroup, which its `render` snippet, `class` and `style` receive. */
export interface CheckboxGroupState extends FieldRootState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** Why the group's value changed. */
export type CheckboxGroupChangeEventReason = typeof REASONS.none;
export type CheckboxGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CheckboxGroupChangeEventReason | T["reasons"],
	{},
	T
>;

/** The last change the group made through its parent checkbox or a child, which the cycle reads. */
export interface CheckboxGroupLastChange {
	/** The value the change proposed. */
	readonly proposed: readonly string[];
	/** The mixed selection the parent returns to: empty once it holds every value. */
	readonly mixed: readonly string[];
	/** The value a parent press changed from; `undefined` for a child's change. */
	readonly from: readonly string[] | undefined;
	/** The value once the change landed, which the app may have stored differently or not yet. */
	readonly stored: readonly string[];
}

/** What a parent checkbox reads of its group, live. */
export interface CheckboxGroupParentView<T extends PlatformTypes> {
	/** Every checkbox value in the group (the `allValues` prop). */
	readonly allValues: readonly string[] | undefined;
	/** The group's current value. */
	readonly value: readonly string[];
	/** Proposes a new group value; the details say whether it was canceled. */
	setValue(value: string[], details: CheckboxGroupChangeEventDetails<T>): boolean;
}

/** What a parent checkbox reads of a child checkbox, live. */
export interface CheckboxChildView {
	/** The child's value: what identifies it in the group. */
	value(): string | undefined;
	/** Whether the child is disabled: a press on the parent leaves it as it is. */
	disabled(): boolean;
	/** The id the child's element renders with, which the parent controls; none for the parent. */
	renderedId(): string | undefined;
}

/** What a parent checkbox's coordination is given once. */
export interface CheckboxGroupParentDeps<T extends PlatformTypes> {
	/** The group that owns the parent checkbox. */
	readonly group: CheckboxGroupParentView<T>;
}

/** The CheckboxGroup props the store reads. */
export interface CheckboxGroupStoreProps<T extends PlatformTypes> {
	/** The values of the checkboxes initially ticked. */
	readonly defaultValue: string[] | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: string[], details: CheckboxGroupChangeEventDetails<T>) => void)
		| undefined;
	/** Every checkbox value in the group, for a parent checkbox. */
	readonly allValues: string[] | undefined;
	/** Whether the group's checkboxes ignore user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a checkbox group is given once, when it is built. */
export interface CheckboxGroupStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<string[] | undefined>;
	/** The field the group is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the group: disabling it disables the group. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/**
	 * The labelable the group is in: its checkboxes in the same labelable don't claim the field's
	 * control id. `NULL_LABELABLE` outside one.
	 */
	readonly labelable: LabelableView;
}
