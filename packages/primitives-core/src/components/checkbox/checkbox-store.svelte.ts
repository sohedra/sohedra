import { untrack } from "svelte";

import {
	ControlLabels,
	FieldControlLink,
	type FieldItemView,
	type FieldRootView,
	type FieldsetView,
	type InputRegistration,
	LabelableControlId,
	type LabelableView,
	NULL_FIELD_ITEM,
	NULL_LABELABLE,
} from "../../foundation/form/index.js";
import {
	type Bound,
	callUser,
	Controllable,
	type PlatformTypes,
	watch,
} from "../../foundation/kernel/index.js";
import type { CheckboxGroupStore } from "../checkbox-group/index.js";
import type { CheckboxRootChangeEventDetails, CheckboxRootState } from "./checkbox-types.js";

/** The Checkbox.Root props the store reads. */
export interface CheckboxStoreProps<T extends PlatformTypes> {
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
	/** The `id` prop: the labelable control's id, unless its labelable gives one. */
	readonly id?: string | undefined;
	/** Whether the visible element is a native button, and so the labelable control itself. */
	readonly nativeButton?: boolean | undefined;
	/** The ids of the elements the user names the checkbox with (web: `aria-labelledby`). */
	readonly labelledBy?: string | null | undefined;
	/** The user's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label?: string | null | undefined;
}

/** What a checkbox is given once, when it is built. */
export interface CheckboxStoreDeps<T extends PlatformTypes> {
	/** The `checked` binding. */
	readonly checked: Bound<boolean | undefined>;
	/** The field the checkbox is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the checkbox: disabling it disables the checkbox. Absent means not. */
	readonly fieldset?: FieldsetView | undefined;
	/** The Field.Item the checkbox is in: disabling it disables the checkbox. Absent means none. */
	readonly fieldItem?: FieldItemView | undefined;
	/** The CheckboxGroup the checkbox is in, or `null`. */
	readonly group: CheckboxGroupStore<T> | null;
	/** The labelable the checkbox is in. Absent means none. */
	readonly labelable?: LabelableView | undefined;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
}

/**
 * A checkbox's state and the changes it accepts, alone or in a group: as a child, or as the parent
 * checkbox that ticks all of them.
 */
export class CheckboxStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => CheckboxStoreProps<T>;
	/** The `checked` binding as given: `undefined` while the checkbox is uncontrolled. */
	readonly #binding: Bound<boolean | undefined>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView | undefined;
	readonly #fieldItem: FieldItemView;
	readonly #group: CheckboxGroupStore<T> | null;

	// 2. Owned objects
	/** The checked state outside a group's control: the `checked` binding, else the store's own. */
	readonly #own: Controllable<boolean>;
	/**
	 * The checkbox as its field sees it. A checkbox in a group isn't its field's control (the group
	 * is), but its element is the focus target its hidden input registers.
	 */
	readonly link: FieldControlLink<T>;
	/** The labelable the checkbox is in. */
	readonly labelable: LabelableView;
	/** The labelable control's id in its labelable. */
	readonly controlId: LabelableControlId;
	/** The checkbox's `aria-labelledby`. */
	readonly labels: ControlLabels;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** The group, while it has a parent checkbox (`allValues`). */
	readonly #parentGroup = $derived.by(() =>
		this.#group?.allValues === undefined ? null : this.#group,
	);
	/**
	 * Whether the group's value decides this checkbox (a child with a value). The group is read
	 * first: outside one, the value (and the field's name it falls back to) is never read.
	 */
	readonly #groupControlled = $derived.by(
		() => this.#group !== null && !this.isParent && this.value !== undefined,
	);
	/** Whether the checkbox ignores user interaction: its own prop or its surroundings'. */
	readonly disabled: boolean = $derived.by(
		() =>
			this.#field.disabled ||
			(this.#fieldset?.disabled ?? false) ||
			this.#fieldItem.disabled ||
			(this.#group?.disabled ?? false) ||
			(this.#props().disabled ?? false),
	);
	/** Whether the user may not tick or untick the checkbox. */
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether the checkbox must be ticked before a form submits. */
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	/** Whether the checkbox is its group's parent checkbox. */
	readonly isParent: boolean = $derived.by(() => this.#props().parent ?? false);
	/** The submitted name: the Field's, else the checkbox's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The checkbox's value in its group: its `value`, else its name. */
	readonly value: string | undefined = $derived.by(() => this.#props().value ?? this.name);
	/** Whether the user may change the checkbox: it is neither disabled nor read-only. */
	readonly interactive: boolean = $derived(!this.disabled && !this.readOnly);
	/** Whether the hidden input is checked. */
	readonly checked: boolean = $derived.by(() => {
		const group = this.#group;
		if (this.#groupControlled && group) {
			return group.value.includes(this.value!);
		}
		const parentGroup = this.#parentGroup;
		if (parentGroup && this.isParent) {
			return parentGroup.parent.checked;
		}
		return this.#own.current;
	});
	/** Whether the checkbox is ticked after a form reset. */
	readonly defaultChecked: boolean = $derived.by(() => {
		const group = this.#group;
		return this.#groupControlled && group
			? group.defaultValue.includes(this.value!)
			: Boolean(this.#props().defaultChecked);
	});
	/** The checked state the checkbox shows. */
	readonly #shownChecked: boolean = $derived.by(() => {
		const parentGroup = this.#parentGroup;
		if (!parentGroup) {
			return this.checked;
		}
		if (this.isParent) {
			return parentGroup.parent.checked;
		}
		const value = this.value;
		return value === undefined
			? Boolean(this.#binding.value)
			: parentGroup.parent.isChildChecked(value);
	});
	/** Whether the checkbox shows the mixed state. */
	readonly indeterminate: boolean = $derived.by(
		() =>
			(this.isParent && this.#parentGroup !== null && this.#parentGroup.parent.indeterminate) ||
			(this.#props().indeterminate ?? false),
	);
	/** The parent checkbox's `aria-controls`: its children's ids. */
	readonly ariaControls: string | undefined = $derived.by(() =>
		this.isParent ? this.#parentGroup?.parent.ariaControls : undefined,
	);
	/** The hidden input's name: none for a parent checkbox, which isn't submitted. */
	readonly inputName: string | undefined = $derived.by(() =>
		this.isParent ? undefined : this.name,
	);
	/** The hidden input's `value`: in a group, only while checked. */
	readonly inputValue: string | undefined = $derived.by(() => {
		const value = this.#props().value;
		if (value === undefined) {
			return undefined;
		}
		return (this.#group ? this.checked && value : value) || "";
	});
	/** Whether the form gets `uncheckedValue`: an unticked, named checkbox outside a group. */
	readonly submitsUncheckedValue: boolean = $derived.by(
		() =>
			!this.checked &&
			this.#group === null &&
			Boolean(this.name) &&
			!this.isParent &&
			this.#props().uncheckedValue !== undefined,
	);
	/**
	 * Whether the checkbox claims its labelable's control id. A group is its field's control, so its
	 * checkboxes sharing its labelable don't; a Field.Item opens a labelable they do own.
	 */
	readonly ownsControlId: boolean = $derived.by(
		() => this.#group === null || this.#group.labelable !== this.labelable,
	);
	/** Checkbox.Root's state. */
	readonly state: CheckboxRootState = $derived.by(() => ({
		...this.#field.state,
		checked: this.#shownChecked,
		disabled: this.disabled,
		readOnly: this.readOnly,
		required: this.required,
		indeterminate: this.indeterminate,
	}));

	/**
	 * Pure: reads no context, so it can be built anywhere. `props` is called inside the deriveds,
	 * so each prop stays reactive.
	 */
	constructor(props: () => CheckboxStoreProps<T>, deps: CheckboxStoreDeps<T>) {
		this.#props = props;
		this.#binding = deps.checked;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.#fieldItem = deps.fieldItem ?? NULL_FIELD_ITEM;
		this.#group = deps.group;
		this.#own = new Controllable<boolean>({
			source: deps.checked,
			default: () => Boolean(props().defaultChecked),
			name: "Checkbox",
			state: "checked",
		});
		this.link = new FieldControlLink(
			() => ({
				value: this.checked,
				name: props().name,
				filled: this.checked,
				disabled: this.disabled,
			}),
			{ field: deps.field },
		);
		const labelable = deps.labelable ?? NULL_LABELABLE;
		this.labelable = labelable;
		// An empty `id` falls back to the labelable's control id.
		this.controlId = new LabelableControlId(
			() => ({ id: props().id || undefined, enabled: this.ownsControlId }),
			{ labelable, defaultId: deps.inputId ?? "" },
		);
		this.labels = new ControlLabels(() => {
			const { labelledBy, label, nativeButton } = props();
			return {
				explicit: labelledBy ?? undefined,
				labelId: labelable.labelId,
				label: label ?? undefined,
				enableFallback: !nativeButton,
				sourceId: nativeButton ? undefined : this.controlId.value,
			};
		});
	}

	/** The field the checkbox is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** The CheckboxGroup the checkbox is in, or `null`. */
	get group(): CheckboxGroupStore<T> | null {
		return this.#group;
	}

	/**
	 * The field link the hidden input registers under: the group's in a group, else its own; none
	 * for a parent checkbox, which isn't submitted.
	 */
	get inputOwner(): FieldControlLink<T> | null {
		if (this.isParent) {
			return null;
		}
		return this.#group ? this.#group.link : this.link;
	}

	/** What the hidden input stands for: in a group, its value; its focus target, the checkbox. */
	get inputRegistration(): InputRegistration<T> {
		// The registration's getter is read when the field needs it.
		const store = () => this;
		return {
			value: this.#group ? this.value : undefined,
			get control() {
				return store().link.element;
			},
		};
	}

	/** The value the field validates on blur: the group's value in a group. */
	get validationValue(): unknown {
		return this.#group ? this.#group.value : this.checked;
	}

	// 4. Intents
	/**
	 * Proposes a checked state. Calls `onCheckedChange` first, then the group's coordination (a
	 * parent checkbox ticks its children, a child updates the group's value). A checkbox that is
	 * disabled or read-only refuses the change without calling either. Returns `false` when it was
	 * refused, a callback canceled or the change didn't take, so the caller can undo the native
	 * toggle.
	 */
	setChecked = (next: boolean, details: CheckboxRootChangeEventDetails<T>): boolean => {
		if (!this.interactive) {
			return false;
		}
		const group = this.#group;
		if (!group) {
			return this.#own.set(next, details, this.#props().onCheckedChange);
		}
		return untrack(() => {
			callUser(this.#props().onCheckedChange, next, details);
			if (details.isCanceled) {
				return false;
			}
			const parentGroup = this.#parentGroup;
			const value = this.value;
			if (parentGroup) {
				if (this.isParent) {
					parentGroup.parent.toggleParent(details);
				} else if (value !== undefined) {
					parentGroup.parent.toggleChild(value, next, details);
				}
				if (details.isCanceled) {
					return false;
				}
			}
			if (!this.#groupControlled && !(parentGroup && this.isParent)) {
				this.#own.assign(next);
			}
			if (value !== undefined && !this.isParent && !parentGroup) {
				const current = group.value;
				group.setValue(
					next ? [...current, value] : current.filter((item) => item !== value),
					details,
				);
			}
			return this.checked === next;
		});
	};

	/**
	 * The platform's input shows `next`, set from outside the checkbox (autofill, a script) or
	 * reporting the checkbox's own state back. Its own state is no change; another goes through
	 * `setChecked`, with its refusals. Returns `false` when the input must show `checked` again.
	 */
	inputChecked = (next: boolean, details: CheckboxRootChangeEventDetails<T>): boolean =>
		next === untrack(() => this.checked) || this.setChecked(next, details);

	/**
	 * A press: proposes the opposite of `checked` through `setChecked`, with its refusals. While
	 * indeterminate, `checked` is the state underneath the mixed one, and a press proposes its
	 * opposite, as a native checkbox click does. A parent checkbox is checked only while all its
	 * children are, so a press while some are proposes `true`; its group decides which change.
	 */
	toggle = (details: CheckboxRootChangeEventDetails<T>): boolean =>
		this.setChecked(!untrack(() => this.checked), details);

	/**
	 * A form reset: back to `defaultChecked` (in a group, the group back to its `defaultValue`)
	 * without calling `onCheckedChange`, and the field's validity goes back to neutral.
	 */
	reset = (): boolean => {
		if (this.#group) {
			return this.#group.reset();
		}
		const written = this.#own.reset();
		this.link.reset();
		return written;
	};

	/** The checkbox lost focus: its field is touched and validates the checkbox's value on blur. */
	focusOut = (): void => {
		this.link.blur(this.validationValue);
	};

	/**
	 * Reports `id`, the rendered element's, to the parent checkbox while this is a child with a
	 * value. Returns the removal function.
	 */
	registerChildId = (id: string | undefined): (() => void) | undefined => {
		const parentGroup = this.#parentGroup;
		const value = this.value;
		if (!parentGroup || this.isParent || value === undefined || !id) {
			return undefined;
		}
		return untrack(() => parentGroup.parent.registerChildId(value, id));
	};

	// 5. Lifetime
	/**
	 * Development warnings, the field link (outside a group: inside one, the group is the field's
	 * control), the control's id, and the disabled state a parent checkbox reads. Called once by
	 * Checkbox.Root.
	 */
	connect(): void {
		this.#own.connect();
		if (!this.#group) {
			this.link.connect();
		}
		this.controlId.connect();
		// A child tells the parent checkbox whether it is disabled.
		watch(
			[() => this.#parentGroup, () => this.value, () => this.disabled],
			([parentGroup, value, disabled]) =>
				parentGroup && value !== undefined
					? parentGroup.parent.setChildDisabled(value, disabled)
					: undefined,
		);
	}
}
