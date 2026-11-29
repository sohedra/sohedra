import { untrack } from "svelte";

import {
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	LabelableControlId,
	type LabelableView,
	NULL_LABELABLE,
} from "../../foundation/form/index.js";
import { type Bound, Controllable, type PlatformTypes } from "../../foundation/kernel/index.js";
import { CheckboxGroupParentStore } from "./checkbox-group-parent-store.svelte.js";
import { sameItems } from "./checkbox-group-rules.js";
import type {
	CheckboxGroupChangeEventDetails,
	CheckboxGroupState,
} from "./checkbox-group-types.js";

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
	/** The fieldset around the group: disabling it disables the group. Absent means not disabled. */
	readonly fieldset?: FieldsetView | undefined;
	/**
	 * The labelable the group is in: its checkboxes in the same labelable don't claim the field's
	 * control id. Absent means none.
	 */
	readonly labelable?: LabelableView | undefined;
}

// Frozen: shared by every group, so no consumer can mutate it.
const EMPTY: string[] = Object.freeze([]) as unknown as string[];

/**
 * A checkbox group's state: the values of its checked checkboxes, its parent checkbox, and the
 * group as its field's control (the field validates the array; its checkboxes' inputs carry the
 * native validity).
 */
export class CheckboxGroupStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => CheckboxGroupStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView | undefined;

	// 2. Owned objects
	/** The values of the checked checkboxes: the `value` binding when controlled, else its own. */
	readonly #value: Controllable<string[]>;
	/** The parent checkbox's coordination with the children. */
	readonly parent: CheckboxGroupParentStore<T>;
	/** The group as its field sees it: the value array, filled while any checkbox is checked. */
	readonly link: FieldControlLink<T>;
	/** The labelable the group is in. */
	readonly labelable: LabelableView;
	/**
	 * The group's place in its labelable: it is named through `aria-labelledby`, so Field.Label
	 * points `for` at none of its checkboxes.
	 */
	readonly #controlId: LabelableControlId;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** The values of the checkboxes ticked after a form reset. */
	readonly defaultValue: readonly string[] = $derived.by(() => this.#props().defaultValue ?? EMPTY);
	/** Whether the group ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() =>
			this.#field.disabled ||
			(this.#fieldset?.disabled ?? false) ||
			(this.#props().disabled ?? false),
	);
	/** Every checkbox value, for a parent checkbox; `undefined` without one. */
	readonly allValues: readonly string[] | undefined = $derived.by(() => this.#props().allValues);
	/** CheckboxGroup's state. */
	readonly state: CheckboxGroupState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
	}));

	/**
	 * Pure: reads no context, so it can be built anywhere. `props` is called inside the deriveds,
	 * so each prop stays reactive.
	 */
	constructor(props: () => CheckboxGroupStoreProps<T>, deps: CheckboxGroupStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		const field = deps.field;
		const value = deps.value;
		// Empty values follow a native `bind:value`: an empty binding takes `defaultValue` at first;
		// once the parent has given a value, `null` or `undefined` empties the group. The store's own
		// writes don't count: a parent re-spreading its props drops an unbound prop's local value.
		let parentGaveValue = untrack(() => value.value) != null;
		let written: string[] | undefined = undefined;
		this.#value = new Controllable<string[]>({
			source: {
				get value() {
					const current = value.value;
					if (current == null) {
						return parentGaveValue ? EMPTY : undefined;
					}
					if (written !== undefined && sameItems(current, written)) {
						return written;
					}
					parentGaveValue = true;
					return current;
				},
				set value(next) {
					written = next;
					// The shared empty array is never handed to a binding, which may mutate it.
					value.value = next === EMPTY ? [] : next;
				},
			},
			default: () => props().defaultValue ?? EMPTY,
			name: "CheckboxGroup",
			state: "value",
		});
		// The view's getters live in an object literal, where `this` is the literal.
		const group = () => this;
		this.parent = new CheckboxGroupParentStore<T>({
			group: {
				get allValues() {
					return props().allValues;
				},
				get value() {
					return group().value;
				},
				setValue: (next, details) => this.setValue(next, details),
			},
		});
		this.link = new FieldControlLink<T>(
			() => ({
				value: this.value,
				// A group has no name of its own: it is submitted under its Field.Root's.
				name: undefined,
				filled: this.value.length > 0,
				disabled: this.disabled,
				// The group registers with its form only under a field name. A getter: the field's name
				// reads its control's link, so reading the name with every prop would loop.
				get formField() {
					return Boolean(field.name);
				},
				getElement: () => field.inputControl(),
				getFormValue: () => this.formValue(),
				sameValue: sameItems,
			}),
			{ field },
		);
		const labelable = deps.labelable ?? NULL_LABELABLE;
		this.labelable = labelable;
		this.#controlId = new LabelableControlId(() => ({ id: null }), { labelable, defaultId: "" });
	}

	/** The field the group is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** The values of the checked checkboxes. */
	get value(): readonly string[] {
		return this.#value.current;
	}

	/** The values a form submits: those whose checkbox the form would include. */
	formValue(): string[] {
		const submitted = this.#field.submittedInputValues(this.link);
		return this.value.filter((value) => submitted.has(value));
	}

	// 4. Intents
	/**
	 * Proposes a new value. Calls `onValueChange` first; returns `false` when it canceled or a
	 * function binding declined.
	 */
	setValue = (next: string[], details: CheckboxGroupChangeEventDetails<T>): boolean =>
		this.#value.set(next, details, this.#props().onValueChange);

	/**
	 * A form reset: back to `defaultValue` without calling `onValueChange`, and the field's validity
	 * goes back to neutral. Each checkbox of the group reports the reset; repeating it is harmless.
	 */
	reset = (): boolean => {
		const written = this.#value.reset();
		this.link.reset();
		return written;
	};

	// 5. Lifetime
	/** Development warnings, the field link and the group's place in its labelable. */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		this.#controlId.connect();
	}
}
