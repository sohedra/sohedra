import { untrack } from "svelte";

import { CollectionItem } from "../../foundation/collection/index.js";
import {
	ControlLabels,
	FieldControlLink,
	type FieldItemView,
	type FieldRootView,
	type InputRegistration,
	LabelableControlId,
	type LabelableView,
	NULL_FIELD_ITEM,
	NULL_LABELABLE,
	serializeValue,
} from "../../foundation/form/index.js";
import { type PlatformTypes, watch } from "../../foundation/kernel/index.js";
import type {
	RadioGroupChangeEventDetails,
	RadioGroupStore,
	RadioInputView,
} from "../radio-group/index.js";
import type { RadioRootState } from "./radio-types.js";

/** The Radio.Root props the store reads. */
export interface RadioStoreProps<Value> {
	/** The radio's value in its group. */
	readonly value: Value;
	/** Whether the radio ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not select the radio. */
	readonly readOnly: boolean | undefined;
	/** Whether a value must be chosen before a form submits. */
	readonly required: boolean | undefined;
	/** The `id` prop: the labelable control's id, unless its labelable gives one. */
	readonly id?: string | undefined;
	/** Whether the visible element is a native button, and so the labelable control itself. */
	readonly nativeButton?: boolean | undefined;
	/** The ids of the elements the user names the radio with (web: `aria-labelledby`). */
	readonly labelledBy?: string | null | undefined;
	/** The user's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label?: string | null | undefined;
}

/** What a radio is given once, when it is built. */
export interface RadioStoreDeps<T extends PlatformTypes> {
	/** The field the radio is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The Field.Item the radio is in: disabling it disables the radio. Absent means none. */
	readonly fieldItem?: FieldItemView | undefined;
	/** The RadioGroup the radio is in, or `null`. */
	readonly group: RadioGroupStore<T> | null;
	/** The labelable the radio is in. Absent means none. */
	readonly labelable?: LabelableView | undefined;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
}

/**
 * A radio's state: checked while its group's value is its own, with the group's disabled,
 * read-only and required states added to its own, and its place in the group's roving tab stop.
 */
export class RadioStore<T extends PlatformTypes = PlatformTypes, Value = unknown> {
	// 1. Inputs
	readonly #props: () => RadioStoreProps<Value>;
	readonly #field: FieldRootView<T>;
	readonly #fieldItem: FieldItemView;
	readonly #group: RadioGroupStore<T> | null;
	/**
	 * Whether the radio was the first enabled one of its group to render: it holds the tab stop
	 * before it registers (on the server, and until hydration) while nothing is checked.
	 */
	readonly #firstEnabled: boolean;
	/** The radio's hidden input, while mounted, which its group may forward. */
	#input: T["element"] | null = null;

	// 2. Owned objects
	/**
	 * The radio as its field sees it, for its focus target and focused state only: the group is
	 * the field's control, and a radio outside a group isn't one.
	 */
	readonly link: FieldControlLink<T>;
	/** The labelable the radio is in. */
	readonly labelable: LabelableView;
	/** The labelable control's id in its labelable. */
	readonly controlId: LabelableControlId;
	/** The radio's `aria-labelledby`. */
	readonly labels: ControlLabels;
	/** The radio's place in its group's roving tab stop; `null` outside a group. */
	readonly entry: CollectionItem<T> | null;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the radio ignores user interaction: its own prop or its surroundings'. */
	readonly disabled: boolean = $derived.by(
		() =>
			this.#field.disabled ||
			this.#fieldItem.disabled ||
			(this.#group?.disabled ?? false) ||
			(this.#props().disabled ?? false),
	);
	/** Whether the user may not select the radio: its own prop or its group's. */
	readonly readOnly: boolean = $derived.by(
		() => (this.#group?.readOnly ?? false) || (this.#props().readOnly ?? false),
	);
	/** Whether a value must be chosen before a form submits: its own prop or its group's. */
	readonly required: boolean = $derived.by(
		() => (this.#group?.required ?? false) || (this.#props().required ?? false),
	);
	/** Whether the user may select the radio: it is neither disabled nor read-only. */
	readonly interactive: boolean = $derived(!this.disabled && !this.readOnly);
	/**
	 * Whether the radio is selected: its group's value is its own. A radio outside a group is
	 * checked only when its value is `""`.
	 */
	readonly checked: boolean = $derived.by(() =>
		this.#group ? this.#group.checkedValue === this.#props().value : this.#props().value === "",
	);
	/**
	 * Whether the radio is its group's active item: checked and enabled. A disabled checked radio
	 * can't hold the group's tab stop, which then falls back to the first enabled radio.
	 */
	readonly active: boolean = $derived(this.checked && !this.disabled);
	/** Whether the radio is selected after a form reset. */
	readonly defaultChecked: boolean = $derived.by(() =>
		this.#group ? this.#group.defaultValue === this.#props().value : this.#props().value === "",
	);
	/** The hidden input's `value`: the radio's value serialized, unless it has none. */
	readonly inputValue: string | undefined = $derived.by(() => {
		const value = this.#props().value;
		return value === undefined ? undefined : serializeValue(value);
	});
	/**
	 * The radio's tab index in its group. Before it registers the group can't know which radio
	 * holds the tab stop: the checked radio does when the group has a value, else the first enabled
	 * radio in render order, so the group is reachable with Tab from the server markup on.
	 */
	readonly tabIndex: 0 | -1 = $derived.by(() => {
		const group = this.#group;
		const entry = this.entry;
		if (!group || !entry) {
			return -1;
		}
		if (entry.element !== null) {
			return group.roving.tabIndex(entry.index);
		}
		if (group.disabled) {
			return -1;
		}
		const holds = group.checkedValue != null ? this.active : this.#firstEnabled;
		return holds ? 0 : -1;
	});
	/** Radio.Root's state. */
	readonly state: RadioRootState = $derived.by(() => ({
		...this.#field.state,
		required: this.required,
		disabled: this.disabled,
		readOnly: this.readOnly,
		checked: this.checked,
	}));

	/**
	 * Pure: reads no context, so it can be built anywhere. In a group, it takes its place in render
	 * order. `props` is called inside the deriveds, so each prop stays reactive.
	 */
	constructor(props: () => RadioStoreProps<Value>, deps: RadioStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldItem = deps.fieldItem ?? NULL_FIELD_ITEM;
		const group = deps.group;
		this.#group = group;
		this.link = new FieldControlLink(
			() => ({
				value: this.checked,
				name: undefined,
				filled: this.checked,
				disabled: this.disabled,
			}),
			{ field: deps.field },
		);
		const labelable = deps.labelable ?? NULL_LABELABLE;
		this.labelable = labelable;
		this.controlId = new LabelableControlId(() => ({ id: props().id }), {
			labelable,
			defaultId: deps.inputId ?? "",
		});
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
		this.entry = group
			? new CollectionItem<T>(() => ({ metadata: null }), {
					collection: group.roving.collection,
				})
			: null;
		this.#firstEnabled = group !== null && !this.disabled && group.roving.guessTabStop();
	}

	/** The field the radio is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** The RadioGroup the radio is in, or `null`. */
	get group(): RadioGroupStore<T> | null {
		return this.#group;
	}

	/** The radios' input name: the group's (its Field's, else its own). */
	get name(): string | undefined {
		return this.#group?.name;
	}

	/** The form that owns the hidden input: the group's. */
	get form(): string | undefined {
		return this.#group?.form;
	}

	/** The field link the hidden input registers under: the group's, none outside a group. */
	get inputOwner(): FieldControlLink<T> | null {
		return this.#group?.link ?? null;
	}

	/** What the hidden input stands for in its group: its value; its focus target, the radio. */
	get inputRegistration(): InputRegistration<T> {
		// The registration's getter is read when the field needs it.
		const radio = () => this;
		return {
			value: this.inputValue,
			get control() {
				return radio().link.element;
			},
		};
	}

	/** Whether the radio's `aria-invalid` shows its field's validity: only inside a group. */
	get reportsInvalid(): boolean {
		return this.#group !== null;
	}

	/** The radio's index in its group's tab stop, `-1` until it registers. */
	#registeredIndex(): number {
		const entry = this.entry;
		return entry !== null && entry.element !== null ? entry.index : -1;
	}

	// 4. Intents
	/**
	 * The hidden input was clicked and is now checked (`next`). A click on the checked radio
	 * changes nothing; otherwise the group's value becomes this radio's, `onValueChange` first.
	 * Returns `false` when the change didn't take, so the caller can undo the native check.
	 */
	setChecked = (next: boolean, details: RadioGroupChangeEventDetails<T>): boolean =>
		untrack(() => {
			if (!next || this.checked) {
				return next === this.checked;
			}
			const group = this.#group;
			const value = this.#props().value;
			if (!group || !this.interactive || value === undefined) {
				return false;
			}
			const taken = group.setValue(value, details);
			if (details.isCanceled) {
				return false;
			}
			this.#field.setTouched(true);
			return taken;
		});

	/**
	 * The platform's input shows `next`, set from outside the radio (autofill, a script) or
	 * reporting the radio's own state back. Its own state is no change; another goes through
	 * `setChecked`, with its refusals. Returns `false` when the input must show `checked` again.
	 */
	inputChecked = (next: boolean, details: RadioGroupChangeEventDetails<T>): boolean =>
		next === untrack(() => this.checked) || this.setChecked(next, details);

	/** A form reset: the group goes back to its `defaultValue` (outside a group, nothing changes). */
	reset = (): boolean => this.#group?.reset() ?? true;

	/**
	 * The radio took focus. In its group it holds the field's focused state until focus leaves the
	 * group. Returns whether it selects itself now: an arrow key moved focus here, and neither a
	 * handler before it prevented the focus nor is the radio refusing selection.
	 */
	focusIn = (prevented: boolean): boolean => {
		const group = this.#group;
		if (!group) {
			return false;
		}
		group.radioFocused(this.link.releaseFocus);
		if (prevented || !this.interactive || !group.selectOnFocus) {
			return false;
		}
		group.selectedOnFocus();
		return true;
	};

	/**
	 * The radio lost focus. A grouped radio's field focus is let go when focus leaves its group, so
	 * only a radio outside a group lets go here.
	 */
	focusOut = (): void => {
		if (!this.#group) {
			this.link.releaseFocus();
		}
	};

	/**
	 * The hidden input mounted: the group may forward it to its `inputRef`, now and whenever the
	 * radio is checked, enabled or disabled. Returns the release function.
	 */
	addInput = (input: T["element"]): (() => void) | undefined => {
		const group = this.#group;
		if (!group) {
			return undefined;
		}
		this.#input = input;
		// The view's getters live in an object literal, where `this` is the literal.
		const radio = () => this;
		const view: RadioInputView = {
			get checked() {
				return radio().checked;
			},
			get disabled() {
				return radio().disabled;
			},
		};
		const release = group.addInput(input, view);
		return () => {
			release();
			if (this.#input === input) {
				this.#input = null;
			}
		};
	};

	// 5. Lifetime
	/**
	 * The control's id, and, in a group, the tab stop and the forwarded input following a radio
	 * that is checked, enabled or disabled after mount. Called once by Radio.Root.
	 */
	connect(): void {
		this.controlId.connect();
		const group = this.#group;
		if (!group) {
			return;
		}
		// The group's tab stop follows a radio that becomes checked and enabled.
		watch(
			() => this.active,
			(active) => {
				if (active) {
					group.radioActivated(untrack(() => this.#registeredIndex()));
				}
			},
		);
		// The group's forwarded input follows the radio's checked and disabled states.
		watch(
			[() => this.checked, () => this.disabled],
			() => {
				if (this.#input !== null) {
					group.offerInput(this.#input);
				}
			},
			{ lazy: true },
		);
	}
}
