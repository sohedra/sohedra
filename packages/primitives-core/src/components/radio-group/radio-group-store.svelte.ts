import { RovingFocus } from "../../foundation/composite/index.js";
import {
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
} from "../../foundation/form/index.js";
import {
	Controllable,
	type FocusFacts,
	FocusLeave,
	type PlatformTypes,
	watch,
} from "../../foundation/kernel/index.js";
import type { MoveModifier } from "../../foundation/move/index.js";
import type {
	RadioGroupChangeEventDetails,
	RadioGroupState,
	RadioGroupStoreProps,
	RadioGroupStoreDeps,
	RadioInputView,
	RadioGroupView,
} from "./radio-group-types.js";

// The arrow keys move between radios with Shift held too.
const MODIFIER_KEYS: readonly MoveModifier[] = ["shiftKey"];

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
	/** Decides that focus left the group, on a platform whose blur doesn't say where it went. */
	readonly #leave: FocusLeave<T> | null;
	readonly #focus: FocusFacts<T> | undefined;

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
		this.roving = new RovingFocus<T>(() => ({ rtl: props().rtl, disabled: this.disabled }), {
			order: deps.order,
			modifierKeys: MODIFIER_KEYS,
		});
		this.#focus = deps.leave?.focus;
		this.#leave = deps.leave
			? new FocusLeave<T>({
					...deps.leave,
					inside: (focus) => focus.appFocused && focus.within(this.#rootElement),
					follows: () => true,
				})
			: null;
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

	/** Whether one of the radios is checked: a value that is no radio's checks none. */
	hasCheckedRadio(): boolean {
		return Array.from(this.#inputs.values()).some((radio) => radio.checked);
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
		this.#leave?.entered();
		this.#releaseFocus = release;
	};

	/** A radio lost focus: the group finds out whether it did too, unless the platform tells it. */
	radioBlurred = (): void => {
		this.#leave?.blurred(() => (this.disabled ? this.#letGo() : this.focusLeft()));
	};

	/** The group no longer has focus, which alone doesn't say that the user left it. */
	#letGo(): void {
		this.#releaseFocus?.();
		this.#releaseFocus = null;
		this.#selectOnFocus = false;
	}

	/**
	 * A registered radio was checked, enabled or disabled, or moved: the tab stop goes to the radio
	 * that should hold it, the checked one unless it is disabled. While focus is inside the group,
	 * it stays on the focused radio so the arrow keys move from it.
	 */
	radioChanged = (): void => {
		if (this.#releaseFocus === null) {
			this.roving.syncTabStop();
		}
	};

	/** Focus left the group: it is touched, no longer focused, and validates in `onBlur` mode. */
	focusLeft = (): void => {
		this.#letGo();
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
		this.#leave?.connect();
		// A radio that is disabled or goes takes focus along, which isn't the user leaving the group.
		watch(
			() => this.#focus?.element === null && this.#focus.settled,
			(isNowhere) => {
				if (isNowhere) {
					this.#letGo();
				}
			},
		);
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
