import { untrack } from "svelte";

import {
	FieldControlLink,
	type FieldRootView,
	LabelableControlId,
	type LabelableView,
	NULL_LABELABLE,
	type TextInputSource,
} from "../../foundation/form/index.js";
import {
	type Bound,
	Controllable,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import type {
	FieldControlChangeEventDetails,
	FieldControlChangeEventReason,
	FieldControlState,
	FieldControlValue,
} from "./field-types.js";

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
	/** The labelable the control is in. Absent means none. */
	readonly labelable?: LabelableView | undefined;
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
export interface FieldControlEnterSource<T extends PlatformTypes> extends TextInputSource {
	/** The form the control submits on Enter, or `null` when it submits none. */
	readonly form: T["element"] | null;
}

const noop = (): void => {};

function serialize(value: FieldControlValue | undefined): string {
	return value == null ? "" : String(value);
}

/**
 * A text control's value and state. One value path: user input, a bound value set from outside
 * and a form reset all write the same `Controllable`, and the platform follows it.
 */
export class FieldControlStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FieldControlStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #flush: () => void;

	// 2. Owned objects
	/** The value: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<FieldControlValue | undefined>;
	/** The control as its field sees it: value, name, filled, disabled. */
	readonly link: FieldControlLink<T>;
	/** The token the field's focused state is held by: the link, as for every control. */
	readonly focusOwner: object;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The control's id in its labelable. */
	readonly controlId: LabelableControlId;
	/** The implicit-submission fallback after Enter. */
	readonly #enterTimeout: Timeout;
	/** Cancels the validation a blur schedules for after the blur handlers ran. */
	#cancelRecommit: (() => void) | undefined;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	readonly #defaultValue = $derived.by(() => this.#props().defaultValue);

	/** Whether the control ignores user interaction: its field's or its own prop. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || (this.#props().disabled ?? false),
	);
	/** The submitted name: the field's, else the control's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The value as the platform shows it (always a string). */
	readonly serialized: string = $derived.by(() => serialize(this.#value.current));
	/** The reset value, as the platform's default value. */
	readonly defaultSerialized: string = $derived.by(() => serialize(this.#defaultValue));
	/** Whether the control holds a value. */
	readonly filled: boolean = $derived.by(() => this.serialized !== "");
	/** Field.Control's state. */
	readonly state: FieldControlState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => FieldControlStoreProps<T>, deps: FieldControlStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#flush = deps.flush ?? noop;
		this.#enterTimeout = new Timeout(deps.field.scheduler);
		const value = deps.value;
		// Empty values follow a native `bind:value`: an empty binding takes `defaultValue` at first;
		// once the parent gave it a value, `null` or `undefined` clears the control. The store's own
		// writes don't count: a parent's re-spread drops an unbound prop's local value.
		let parentGaveValue = untrack(() => value.value) != null;
		let written: unknown = undefined;
		this.#value = new Controllable<FieldControlValue | undefined>({
			source: {
				get value() {
					const current = value.value;
					if (current != null) {
						if (!Object.is(current, written)) {
							parentGaveValue = true;
						}
						return current;
					}
					return parentGaveValue ? "" : undefined;
				},
				set value(next) {
					written = next;
					value.value = next;
				},
			},
			default: () => this.#defaultValue,
			name: "Field.Control",
			state: "value",
		});
		this.link = new FieldControlLink(
			() => ({
				value: this.serialized,
				name: props().name,
				filled: this.filled,
				disabled: this.disabled,
			}),
			{ field: deps.field },
		);
		this.focusOwner = this.link;
		const labelable = deps.labelable ?? NULL_LABELABLE;
		this.labelable = labelable;
		this.controlId = new LabelableControlId(() => ({ id: props().id }), {
			labelable,
			defaultId: deps.defaultId ?? "",
		});
	}

	/** The field the control is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	// 4. Intents
	/**
	 * Proposes a user-typed value. Calls `onValueChange` first; returns `false` when it canceled or
	 * a function binding declined, so the caller can revert what the platform shows.
	 */
	setValue = (next: string, details: FieldControlChangeEventDetails<T>): boolean =>
		this.#value.set(
			next,
			details,
			this.#props().onValueChange as
				| ((value: FieldControlValue | undefined, d: FieldControlChangeEventDetails<T>) => void)
				| undefined,
		);

	/**
	 * The control shows `text`: typed, or set from outside (autofill, a script). Returns `false`
	 * when the control is disabled or the change was canceled or declined, so the platform shows
	 * `serialized` again. An accepted change is flushed before the field's dirty and validation
	 * run; a prevented event changes the value but neither clears errors nor validates.
	 */
	input = (
		text: string,
		event: PlatformEvent<T, FieldControlChangeEventReason>,
		source: TextInputSource,
	): boolean => {
		if (untrack(() => this.disabled)) {
			return false;
		}
		if (this.#props().echoesWrites && text === untrack(() => this.serialized)) {
			// The platform reporting a written value back: no change.
			return true;
		}
		if (!this.setValue(text, createChangeEventDetails(REASONS.none, event))) {
			return false;
		}
		this.link.beginUserChange();
		this.#flush();
		this.link.endUserChange(!source.prevented);
		return true;
	};

	/** The control took focus: the field is focused, unless the control is disabled. */
	focusIn = (): void => {
		if (!untrack(() => this.disabled)) {
			this.#field.focus(this.focusOwner);
		}
	};

	/**
	 * The control lost focus showing `text`: the field is touched and no longer focused, and in
	 * `onBlur` mode validates `text`, and again a microtask later if a later blur handler changed
	 * the value to anything but the initial one. The microtask is canceled when the control goes.
	 */
	focusOut = (text: string): void => {
		const field = this.#field;
		field.setTouched(true);
		field.blur(this.focusOwner);
		if (field.validationMode !== "onBlur") {
			return;
		}
		void field.commit(text);
		this.#cancelRecommit?.();
		this.#cancelRecommit = field.scheduler.microtask(() => {
			this.#cancelRecommit = undefined;
			this.#flush();
			const next = untrack(() => this.serialized);
			const initial = untrack(() => field.validityData.initialValue) ?? "";
			if (next !== text && next !== initial) {
				void field.commit(next);
			}
		});
	};

	/**
	 * Enter: the field is touched and validates the text `readText` returns. In the field's own
	 * Form, when not prevented, implicit submission runs after the key, so the field validates only
	 * if the form was not submitted by then (a 0 ms fallback that reads the text when it runs).
	 */
	enter = (readText: () => string, source: FieldControlEnterSource<T>): void => {
		const field = this.#field;
		field.setTouched(true);
		if (source.form !== null && source.form === field.form.element && !source.prevented) {
			const submitCount = field.form.submitCount;
			this.#enterTimeout.start(0, () => {
				if (field.form.submitCount === submitCount) {
					void field.commit(readText());
				}
			});
		} else {
			void field.commit(readText());
		}
	};

	/**
	 * Takes a value the platform already shows (text typed before hydration), without the callback.
	 * It becomes the field's baseline: not a change, so neither dirty nor validated.
	 */
	adopt = (next: string): void => {
		this.#value.assign(next);
		this.link.markSeen();
	};

	/**
	 * Form reset: back to `defaultValue` without calling `onValueChange`, since a reset is not a
	 * user change, and the field's validity goes back to neutral.
	 */
	reset = (): void => {
		this.#value.reset();
		this.link.reset();
	};

	// 5. Lifetime
	/**
	 * The field link, the control's id, the default value and the Enter fallback. Called once by
	 * Field.Control.
	 */
	connect(): void {
		this.link.connect();
		this.controlId.connect();
		// The Enter fallback never outlives the control.
		$effect(() => this.#enterTimeout.clear);
		// A blur's later validation never outlives the control.
		$effect(() => () => this.#cancelRecommit?.());
		// A new `defaultValue` replaces a value that still equals the previous default, as on a
		// native input the user hasn't edited (a data reload). No warning, no validation.
		watch(
			() => this.#defaultValue,
			(next, previous) => {
				if (this.serialized !== serialize(previous)) {
					return;
				}
				this.#value.assign(next);
				this.link.markSeen();
			},
			{ lazy: true },
		);
	}
}
