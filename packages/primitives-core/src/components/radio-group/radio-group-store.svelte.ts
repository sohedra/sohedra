import { type ModifierKey, RovingFocus } from "../../foundation/composite/index.js";
import {
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	type Bound,
	Controllable,
	type OrderService,
	type PlatformTypes,
	type TextDirection,
	watch,
} from "../../foundation/kernel/index.js";
import type { RadioGroupChangeEventDetails, RadioGroupState } from "./radio-group-types.js";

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
	/** The text direction: Left and Right swap in `rtl`. */
	readonly direction: TextDirection;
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
	/** The radio that took focus selected itself. */
	selectedOnFocus(): void;
	/** A radio took focus; `release` lets the group's focus go. */
	radioFocused(release: () => void): void;
	/** The radio at `index` was activated. */
	radioActivated(index: number): void;
	/** A radio's hidden input joined the group; returns its removal. */
	addInput(input: T["element"], view: RadioInputView): () => void;
	/** A radio's hidden input may become the group's input. */
	offerInput(input: T["element"]): void;
}

// The arrow keys move between radios with Shift held too.
const MODIFIER_KEYS: readonly ModifierKey[] = ["Shift"];

/**
 * A radio group's state: the checked value, the roving tab stop between its radios (the checked
 * radio taking it), and the group as its field's control (the field validates the value; the
 * radios' inputs carry the native validity).
 */
export class RadioGroupStore<
	T extends PlatformTypes = PlatformTypes,
	Value = unknown,
> implements RadioGroupView<T> {
	// 1. Inputs
	readonly #props: () => RadioGroupStoreProps<T, Value>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	readonly #labelable: LabelableView;

	// 2. Owned objects
	/** The checked value: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<Value | null | undefined>;
	/** The roving tab stop between the radios. */
	readonly roving: RovingFocus<T>;
	/** The group as its field sees it: the checked value, filled while a radio is checked. */
	readonly link: FieldControlLink<T>;
	/**
	 * Whether an arrow key moved focus between the radios: the radio that takes focus then selects
	 * itself. Cleared once it has, and when focus leaves the group.
	 */
	#selectOnFocus = $state(false);
	/** The input the group's `inputRef` forwards. */
	#forwardedInput: T["element"] | null = $state.raw(null);
	// Bookkeeping nothing renders: the radios' inputs with what the group reads of them, the first
	// input that was enabled when it was offered (the fallback once the value is cleared), the
	// group's element, and the release of the field's focused state the last focused radio holds.
	readonly #inputs = new Map<T["element"], RadioInputView>();
	#firstEnabledInput: T["element"] | null = null;
	#rootElement: T["element"] | null = null;
	#releaseFocus: (() => void) | null = null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the group ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** Whether the user may not select another radio. */
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether a radio must be selected before a form submits. */
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	/** The radios' input name: the Field's, else the group's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The form that owns the radios' inputs. */
	readonly form: string | undefined = $derived.by(() => this.#props().form);
	/** The group's `aria-labelledby`: the field's label, else the fieldset's legend. */
	readonly labelledBy: string | undefined = $derived.by(
		() => this.#labelable.labelId ?? this.#fieldset.legendId,
	);
	/** RadioGroup's state. */
	readonly state: RadioGroupState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
		required: this.required,
		readOnly: this.readOnly,
	}));

	/**
	 * Pure: reads no context, so it can be built anywhere. `props` is called inside the deriveds,
	 * so each prop stays reactive.
	 */
	constructor(props: () => RadioGroupStoreProps<T, Value>, deps: RadioGroupStoreDeps<T, Value>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.#labelable = deps.labelable;
		const value = deps.value;
		// An empty value follows a native `bind:group`: once the parent has given a value, setting it
		// to `undefined` clears the selection (read as `null`). The store's own writes don't count:
		// a parent re-spreading its props drops an unbound prop's local value.
		let parentGaveValue = value.value !== undefined;
		let written: { value: Value | null | undefined } | null = null;
		this.#value = new Controllable<Value | null | undefined>({
			source: {
				get value() {
					const current = value.value;
					if (current === undefined) {
						return parentGaveValue ? null : undefined;
					}
					if (written === null || !Object.is(current, written.value)) {
						parentGaveValue = true;
					}
					return current;
				},
				set value(next) {
					written = { value: next };
					value.value = next;
				},
			},
			default: () => props().defaultValue,
			name: "RadioGroup",
			state: "value",
		});
		// A disabled group leaves the tab order; a single disabled radio doesn't.
		this.roving = new RovingFocus<T>(
			() => ({ rtl: props().direction === "rtl", disabled: this.disabled }),
			{ order: deps.order, modifierKeys: MODIFIER_KEYS },
		);
		const field = deps.field;
		this.link = new FieldControlLink<T>(
			() => ({
				value: this.checkedValue ?? null,
				name: props().name,
				filled: this.checkedValue != null,
				disabled: this.disabled,
				getElement: () => field.inputControl(),
				getFormValue: () => this.formValue(),
				sameValue: (a, b) => a === b,
			}),
			{ field },
		);
	}

	/** The field the group is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** The labelable the group is in. */
	get labelable(): LabelableView {
		return this.#labelable;
	}

	/** The value of the checked radio; `undefined` (or `null`) while none is checked. */
	get checkedValue(): Value | null | undefined {
		return this.#value.current;
	}

	/** The value a form reset restores. */
	get defaultValue(): Value | undefined {
		return this.#props().defaultValue;
	}

	/** Whether the radio that takes focus next selects itself (an arrow key moved focus). */
	get selectOnFocus(): boolean {
		return this.#selectOnFocus;
	}

	/** The group's element, which a radio's focus stays within while it moves between radios. */
	get rootElement(): T["element"] | null {
		return this.#rootElement;
	}

	/** The hidden input the group's `inputRef` points at: the checked radio's, else the first's. */
	get forwardedInput(): T["element"] | null {
		return this.#forwardedInput;
	}

	/**
	 * The value a form submits: the checked value while its radio's input is one the form would
	 * submit (enabled, in that form), else `null`, as native form data has no entry then.
	 */
	formValue(): Value | null {
		const submitted = this.#field.submittedInputValues(this.link);
		return submitted.size > 0 ? (this.checkedValue ?? null) : null;
	}

	// 4. Intents
	/**
	 * Proposes a new value. Calls `onValueChange` first; returns `false` when it canceled or a
	 * function binding declined.
	 */
	setValue = (next: Value, details: RadioGroupChangeEventDetails<T>): boolean => {
		const onValueChange = this.#props().onValueChange;
		return this.#value.set(
			next,
			details,
			onValueChange && ((_value, changeDetails) => onValueChange(next, changeDetails)),
		);
	};

	/**
	 * A form reset: back to `defaultValue` without calling `onValueChange`, and the field's validity
	 * goes back to neutral. Each radio of the group reports the reset; repeating it is harmless.
	 */
	reset = (): boolean => {
		const written = this.#value.reset();
		this.link.reset();
		return written;
	};

	/** An arrow key went down in the group: the radio it focuses selects itself. */
	arrowKeyDown = (): void => {
		this.#selectOnFocus = true;
	};

	/** A radio selected itself on focus. */
	selectedOnFocus = (): void => {
		this.#selectOnFocus = false;
	};

	/**
	 * A radio took focus; `release` clears the field's focused state it holds. Focus may move on to
	 * another element inside the group, which keeps the field focused until focus leaves the group.
	 */
	radioFocused = (release: () => void): void => {
		this.#releaseFocus = release;
	};

	/**
	 * The radio at `index` became checked and enabled after mount: it takes the tab stop, unless
	 * focus is inside the group, where the tab stop stays on the focused radio so the arrow keys
	 * move from it.
	 */
	radioActivated = (index: number): void => {
		if (index === -1 || this.#releaseFocus !== null) {
			return;
		}
		if (this.roving.highlightedIndex !== index) {
			this.roving.highlight(index);
		}
	};

	/** Focus left the group: it is touched, no longer focused, and validates in `onBlur` mode. */
	focusLeft = (): void => {
		this.#releaseFocus?.();
		this.#releaseFocus = null;
		this.#selectOnFocus = false;
		this.#field.setTouched(true);
		if (this.#field.validationMode === "onBlur") {
			void this.#field.commit(this.checkedValue);
		}
	};

	/** The group's element mounted. Returns the release function. */
	setRootElement = (element: T["element"]): (() => void) => {
		this.#rootElement = element;
		return () => {
			if (this.#rootElement === element) {
				this.#rootElement = null;
			}
		};
	};

	/**
	 * A radio's hidden input mounted. Returns the release function, which drops it from the
	 * forwarded input when it is the one forwarded.
	 */
	addInput = (input: T["element"], view: RadioInputView): (() => void) => {
		this.#inputs.set(input, view);
		this.offerInput(input);
		return () => {
			this.#inputs.delete(input);
			if (this.#firstEnabledInput === input) {
				this.#firstEnabledInput = null;
			}
			if (this.#forwardedInput === input) {
				this.#forwardedInput = null;
			}
		};
	};

	/**
	 * A radio's input was added, or its radio was checked, enabled or disabled: an enabled input
	 * becomes the forwarded one when it is checked, or nothing (enabled) is forwarded yet.
	 */
	offerInput = (input: T["element"]): void => {
		const view = this.#inputs.get(input);
		if (!view || view.disabled) {
			return;
		}
		this.#firstEnabledInput ??= input;
		const current = this.#forwardedInput;
		const currentView = current === null ? undefined : this.#inputs.get(current);
		if (view.checked || currentView === undefined || currentView.disabled) {
			this.#forwardedInput = input;
		}
	};

	// 5. Lifetime
	/**
	 * Development warnings, the field link, and the forwarded input falling back to the first
	 * enabled one when the value is cleared. Called once by RadioGroup.
	 */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		// A cleared value forwards the first enabled input again.
		watch(
			() => this.checkedValue,
			(value) => {
				const fallback = this.#firstEnabledInput;
				const view = fallback === null ? undefined : this.#inputs.get(fallback);
				if (value == null && fallback !== null && view && !view.disabled) {
					this.#forwardedInput = fallback;
				}
			},
		);
	}
}
