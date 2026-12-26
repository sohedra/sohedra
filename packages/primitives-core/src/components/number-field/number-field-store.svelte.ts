import {
	FieldControlLink,
	type FieldRootView,
	type FieldsetView,
	LabelableControlId,
	type LabelableView,
	type TextInputFacts,
} from "../../foundation/form/index.js";
import {
	callUser,
	Controllable,
	createChangeEventDetails,
	createGenericEventDetails,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	UserChanges,
} from "../../foundation/kernel/index.js";
import {
	formatNumber,
	type NumberFormatOptionsWithRounding,
	toValidatedNumber,
} from "../../foundation/number/index.js";
import { numberMismatch } from "./number-field-rules.js";
import { NumberFieldTextEntry } from "./number-field-text-entry.js";
import type {
	NumberFieldRootChangeEventDetails,
	NumberFieldRootCommitEventReason,
	NumberFieldRootState,
	NumberFieldStep,
	StepModifiers,
	NumberFieldStoreProps,
	NumberFieldStoreDeps,
	IncrementParams,
	ValueCallback,
} from "./number-field-types.js";

/**
 * A number field's value, the text its input shows and its state. The text follows the formatted
 * value, except while the user has typed text that isn't committed yet: text the user is typing is
 * held (value changes don't replace it); released text stays until a change goes through or the
 * value moves.
 */
export class NumberFieldStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NumberFieldStoreProps<T>;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	readonly #platform: Pick<Platform<T>, "locale">;

	// 2. Owned objects
	/**
	 * The user's accepted steps (a stepper, a key, the wheel, a scrub): the platform's hidden input
	 * announces each. Typed text is announced by the input it's typed in.
	 */
	readonly userChanges = new UserChanges();
	/** The value: the `value` binding when controlled, else the store's own. */
	readonly #value: Controllable<number | null | undefined>;
	/** The field as its Field sees it: value, name, filled, disabled. */
	readonly link: FieldControlLink<T>;
	/** The labelable the number field is in. */
	readonly labelable: LabelableView;
	/** The input's id in its labelable (a Field's label points at it). */
	readonly controlId: LabelableControlId;
	/** Text entry in the input and autofill of the hidden input. */
	readonly textEntry: NumberFieldTextEntry<T>;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor.
	#scrubbing = $state(false);
	#input = $state.raw<T["element"] | null>(null);
	// The input's text: text that replaces the formatted value (`null` shows the value), whether
	// the user's typed text is held, and the value the text was released at.
	#text = $state<string | null>(null);
	#holding = $state(false);
	#releasedAt = $state<number | null>(null);
	// Nothing renders these: the last value a change stored (the value to commit), and whether a
	// change is waiting for its commit.
	#lastChangedValue: number | null = null;
	#hasPendingCommit = false;

	/** Whether the field ignores user interaction: its own prop, its field's or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** Whether the user can't change the value. */
	readonly readOnly: boolean = $derived.by(() => this.#props().readOnly ?? false);
	/** Whether the user may change the value: it is neither disabled nor read-only. */
	readonly interactive: boolean = $derived(!this.disabled && !this.readOnly);
	/** Whether a form needs a value. */
	readonly required: boolean = $derived.by(() => this.#props().required ?? false);
	/** The submitted name: the Field's, else the number field's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The id of the form the field's inputs belong to, if not the one they sit in. */
	readonly form: string | undefined = $derived.by(() => this.#props().form);
	/** The lowest value, if any. */
	readonly min: number | undefined = $derived.by(() => this.#props().min);
	/** The highest value, if any. */
	readonly max: number | undefined = $derived.by(() => this.#props().max);
	/** The lowest value, or the lowest safe integer. */
	readonly minWithDefault: number = $derived(this.min ?? Number.MIN_SAFE_INTEGER);
	/** The highest value, or the highest safe integer. */
	readonly maxWithDefault: number = $derived(this.max ?? Number.MAX_SAFE_INTEGER);
	/** The amount a plain step moves by (`step="any"` steps by 1). */
	readonly step: number = $derived.by(() => {
		const step = this.#props().step ?? 1;
		return step === "any" ? 1 : step;
	});
	/** The rule of a native number input the value breaks, for a platform without one. */
	readonly mismatch: ReturnType<typeof numberMismatch> = $derived.by(() =>
		numberMismatch(this.value, { min: this.min, max: this.max, step: this.#props().step }),
	);
	/** Whether the wheel steps the focused input. */
	readonly allowWheelScrub: boolean = $derived.by(() => this.#props().allowWheelScrub ?? false);
	/** Whether typed text may leave the range unclamped. */
	readonly allowOutOfRange: boolean = $derived.by(() => this.#props().allowOutOfRange ?? false);
	/** How the value is formatted and parsed. */
	readonly format: NumberFormatOptionsWithRounding | undefined = $derived.by(
		() => this.#props().format,
	);
	/** The platform's locales argument. */
	readonly locale: unknown = $derived.by(() => this.#props().locale);
	/** The value: a number, or `null` when empty. */
	readonly value: number | null = $derived.by(() => this.#value.current ?? null);
	readonly #formatted: string = $derived.by(() =>
		formatNumber(this.#platform.locale, this.value, this.locale, this.format),
	);
	/** The text the input shows: the formatted value, or text that replaces it. */
	readonly inputValue: string = $derived.by(() => {
		const text = this.#text;
		if (text === null || (!this.#holding && this.value !== this.#releasedAt)) {
			return this.#formatted;
		}
		return text;
	});
	/** NumberField.Root's state, which every part renders. */
	readonly state: NumberFieldRootState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
		readOnly: this.readOnly,
		required: this.required,
		value: this.value,
		inputValue: this.inputValue,
		scrubbing: this.#scrubbing,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => NumberFieldStoreProps<T>, deps: NumberFieldStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.#platform = deps.platform;
		const value = deps.value;
		// Empty values follow a native `bind:value`: an unset binding takes `defaultValue` at first;
		// once the parent has given a value, `undefined` clears the field as `null` does. The store's
		// own writes don't count: a parent's re-spread drops an unbound prop's local value.
		let parentGaveValue = value.value !== undefined;
		let written: unknown;
		this.#value = new Controllable<number | null | undefined>({
			source: {
				get value() {
					const given = value.value;
					if (given !== undefined) {
						if (!Object.is(given, written)) {
							parentGaveValue = true;
						}
						return given;
					}
					return parentGaveValue ? null : undefined;
				},
				set value(next) {
					written = next;
					value.value = next;
				},
			},
			default: () => this.#props().defaultValue ?? undefined,
			name: "NumberField",
			state: "value",
		});
		this.link = new FieldControlLink(
			() => ({
				value: this.value,
				name: props().name,
				filled: this.value !== null,
				disabled: this.disabled,
				// `null` is the empty value: back at a `null` baseline, the field is pristine again.
				sameValue: (a: unknown, b: unknown) => a === b,
			}),
			{ field: deps.field },
		);
		this.labelable = deps.labelable;
		this.controlId = new LabelableControlId(() => ({ id: props().id }), {
			labelable: deps.labelable,
			defaultId: deps.defaultId,
		});
		this.textEntry = new NumberFieldTextEntry<T>({ root: this, platform: deps.platform });
	}

	/** The field the number field is in. */
	get field(): FieldRootView<T> {
		return this.#field;
	}

	/** Whether this field's scrub area is scrubbing. */
	get scrubbing(): boolean {
		return this.#scrubbing;
	}

	/** The visible input, attached by the platform. */
	get input(): T["element"] | null {
		return this.#input;
	}

	/** Whether the input shows text the user typed (not yet synced with the value). */
	get hasManualInput(): boolean {
		return this.#holding;
	}

	/** Whether a change is waiting for its commit. */
	get hasPendingCommit(): boolean {
		return this.#hasPendingCommit;
	}

	/** The value to commit: the last value a change stored, else the current value. */
	get committedValue(): number | null {
		return this.#lastChangedValue ?? this.value;
	}

	/** The amount a step moves by with these modifiers: alt `smallStep`, shift `largeStep`. */
	stepAmount(modifiers?: StepModifiers): number {
		if (modifiers?.altKey) {
			return this.#props().smallStep ?? 0.1;
		}
		if (modifiers?.shiftKey) {
			return this.#props().largeStep ?? 10;
		}
		return this.step;
	}

	// 4. Intents
	/**
	 * Proposes `unvalidated`: for a `step`, moved from its previous value by whole steps in exact
	 * decimals or snapped (with `snapOnStep`); clamped (except direct text entry with
	 * `allowOutOfRange`) and rounded. Then `onValueChange` runs and the value is stored unless it
	 * canceled. Returns whether the change went through.
	 */
	setValue = (
		unvalidated: number | null,
		details: NumberFieldRootChangeEventDetails<T>,
		step?: NumberFieldStep,
	): boolean => {
		// Direct text entry (typing, pasting, clearing, autofill) behaves natively; steps clamp.
		const isInputReason = details.reason.indexOf("input-") === 0 || details.reason === REASONS.none;
		const shouldClamp = !this.allowOutOfRange || !isInputReason;

		const validated = toValidatedNumber(this.#platform.locale, unvalidated, {
			step: step?.step,
			minWithDefault: this.minWithDefault,
			maxWithDefault: this.maxWithDefault,
			minWithZeroDefault: this.min ?? 0,
			format: this.format,
			snapOnStep: this.#props().snapOnStep ?? false,
			small: step?.small ?? false,
			shouldClamp,
			previousValue: step?.previousValue,
			steps: step?.steps,
		});

		// Direct entry reports a change even when the number is unchanged: the typed text may
		// clamp or snap back to the current value.
		const value = this.value;
		const shouldFireChange =
			validated !== value || (isInputReason && (unvalidated !== value || this.#holding));

		if (shouldFireChange) {
			const written = this.#value.set(
				validated,
				details,
				this.#props().onValueChange as ValueCallback<T>,
			);
			if (details.isCanceled) {
				// A vetoed change isn't applied, so callers don't commit it.
				return false;
			}
			this.#hasPendingCommit = true;
			if (written && !isInputReason) {
				this.userChanges.record();
			}
		}
		// The change went through: the formatted value shows, unless the user is typing.
		if (!this.#holding) {
			this.#text = null;
		}
		this.#lastChangedValue = validated;
		return shouldFireChange;
	};

	/**
	 * Steps the value by `steps` times `amount` in `direction`. An empty field is seeded with 0
	 * instead (clamped into range, not snapped: the seed isn't a step).
	 */
	increment = (amount: number, params: IncrementParams<T>): boolean => {
		const previousValue = params.currentValue ?? this.value;
		if (previousValue === null) {
			return this.setValue(0, createChangeEventDetails(params.reason, params.event));
		}
		const step = amount * params.direction;
		const steps = params.steps ?? 1;
		return this.setValue(
			previousValue + step * steps,
			createChangeEventDetails(params.reason, params.event, undefined, {
				direction: params.direction,
			}),
			{ previousValue, step, steps, small: params.modifiers?.altKey ?? false },
		);
	};

	/** Reports a commit to `onValueCommitted`. */
	commit = (
		value: number | null,
		reason: NumberFieldRootCommitEventReason,
		event: PlatformEvent<T, NumberFieldRootCommitEventReason>,
	): void => {
		this.#hasPendingCommit = false;
		callUser(this.#props().onValueCommitted, value, createGenericEventDetails(reason, event));
	};

	/**
	 * The input took focus: the field is focused. A prevented focus, or one on a disabled field,
	 * changes nothing (a read-only input is still focusable).
	 */
	inputFocusIn = (source: TextInputFacts): void => {
		if (source.prevented || this.disabled) {
			return;
		}
		this.link.focus();
	};

	/**
	 * The input lost focus: the field is touched and no longer focused, then the typed text
	 * commits. A prevented blur, or one on a disabled field, changes nothing.
	 */
	inputFocusOut = (
		event: PlatformEvent<T, typeof REASONS.inputBlur>,
		source: TextInputFacts,
	): void => {
		if (source.prevented || this.disabled) {
			return;
		}
		this.#field.setTouched(true);
		this.link.releaseFocus();
		this.textEntry.blur(event);
	};

	/** Starts a new step interaction: until a change stores a value, the commit is the current one. */
	resetLastChanged = (value: number | null = null): void => {
		this.#lastChangedValue = value;
	};

	/** A scrub area of this field started or stopped scrubbing. */
	setScrubbing = (scrubbing: boolean): void => {
		this.#scrubbing = scrubbing;
	};

	/** Holds `text`, typed by the user, until it is released. */
	holdText = (text: string): void => {
		this.#text = text;
		this.#holding = true;
	};

	/**
	 * The display follows the value again (a step, the wheel, a blur), but keeps its text (or
	 * `text`) until a change goes through or the value moves.
	 */
	releaseText = (text?: string): void => {
		if (text !== undefined) {
			this.#text = text;
		}
		this.#holding = false;
		this.#releasedAt = this.value;
	};

	/** Shows the formatted value again. */
	syncText = (): void => {
		this.#text = null;
		this.#holding = false;
	};

	/** The platform attached the visible input. Returns the release. */
	attachInput = (element: T["element"]): (() => void) => {
		this.#input = element;
		return () => {
			if (this.#input === element) {
				this.#input = null;
			}
		};
	};

	/**
	 * Form reset: back to `defaultValue` without `onValueChange`, since a reset is not a user
	 * change; the display syncs and the field's validity goes back to neutral.
	 */
	reset = (): void => {
		this.syncText();
		this.#value.reset();
		this.#lastChangedValue = null;
		this.#hasPendingCommit = false;
		this.link.reset();
	};

	// 5. Lifetime
	/** Development warnings, the field link and the input's id. Called once by NumberField.Root. */
	connect(): void {
		this.#value.connect();
		this.link.connect();
		this.controlId.connect();
	}
}
