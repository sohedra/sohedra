import { untrack } from "svelte";

import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import { parseNumber } from "../../foundation/number/index.js";
import {
	isTouchLikePointerType,
	type PointerPress,
	PressAndHold,
	type PressAndHoldListeners,
} from "../../foundation/press/index.js";
import type { NumberFieldStore } from "./number-field-store.svelte.js";
import type { NumberFieldIncrementState, StepModifiers } from "./number-field-types.js";

type PressReason = typeof REASONS.incrementPress | typeof REASONS.decrementPress;

/** A press on a stepper: the platform's event and the modifier keys it carried. */
export interface StepperInput<T extends PlatformTypes> {
	/** The platform's event for the press. */
	readonly event: PlatformEvent<T, PressReason>;
	/** The modifier keys held: alt steps by `smallStep`, shift by `largeStep`. */
	readonly modifiers: StepModifiers;
}

/** The facts of a click on a stepper. */
export interface StepperClickSource {
	/** Whether a handler before the stepper's prevented the click. */
	readonly defaultPrevented: boolean;
	/** The click count: `0` for a keyboard or assistive click. */
	readonly detail: number;
}

/** The Increment or Decrement props the store reads. */
export interface NumberFieldStepperStoreProps {
	/** Whether the button ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a stepper is given once, when it is built. */
export interface NumberFieldStepperStoreDeps<T extends PlatformTypes> {
	/** The number field the stepper steps. */
	readonly root: NumberFieldStore<T>;
	/** The platform's listeners for a hold: the release anywhere, the blocked context menu. */
	readonly listeners: PressAndHoldListeners<StepperInput<T>>;
	/** Whether the stepper increments (NumberField.Increment) or decrements. */
	readonly isIncrement: boolean;
}

/**
 * NumberField.Increment's or Decrement's state and press handling: a click steps once, a pointer
 * press steps and repeats while held. Text the user typed but didn't commit is applied before the
 * first step. Disabled at the bound it steps towards.
 */
export class NumberFieldStepperStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NumberFieldStepperStoreProps;
	/** The number field the stepper steps. */
	readonly root: NumberFieldStore<T>;
	/** Whether the stepper increments. */
	readonly isIncrement: boolean;

	// 2. Owned objects
	/** The press-and-hold gesture; the platform reports its pointer and mouse input to it. */
	readonly pressAndHold: PressAndHold<StepperInput<T>>;

	// 3. Public state
	// Nothing renders it: the number the next step starts from (typed text just applied), else the
	// value.
	#stepFrom: number | null = null;

	/** Why a press of this stepper changes the value. */
	readonly reason: PressReason;
	/** The default accessible name. */
	readonly label: string;
	readonly #atBoundary = $derived.by(() => {
		const value = this.root.value;
		return (
			value != null &&
			(this.isIncrement ? value >= this.root.maxWithDefault : value <= this.root.minWithDefault)
		);
	});
	/** The button's disabled state: its own, the field's, or at the bound it steps towards. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.root.disabled || this.#atBoundary,
	);
	/** Whether presses step: not disabled, and the field isn't read-only. */
	readonly interactive: boolean = $derived.by(() => !this.disabled && !this.root.readOnly);
	/** The stepper's state: the root's, with its own `disabled`. */
	readonly state: NumberFieldIncrementState = $derived.by(() => ({
		...this.root.state,
		disabled: this.disabled,
	}));

	/** Pure: reads no context. Its timers run on the root's platform. */
	constructor(props: () => NumberFieldStepperStoreProps, deps: NumberFieldStepperStoreDeps<T>) {
		const root = deps.root;
		this.#props = props;
		this.root = root;
		this.isIncrement = deps.isIncrement;
		this.reason = deps.isIncrement ? REASONS.incrementPress : REASONS.decrementPress;
		this.label = deps.isIncrement ? "Increase" : "Decrease";
		this.pressAndHold = new PressAndHold({
			scheduler: root.platform.scheduler,
			listeners: deps.listeners,
			tick: (input) => this.#step(input),
			// Every release commits; with no change during the hold, the current value.
			onStop: (input) => root.commit(root.committedValue, this.reason, input.event),
		});
	}

	#step(input: StepperInput<T> | undefined): boolean {
		const root = this.root;
		// A hold always starts from a press, which carries its event.
		const { event, modifiers } = input!;
		const currentValue = this.#stepFrom;
		this.#stepFrom = null;
		return root.increment(root.stepAmount(modifiers), {
			direction: this.isIncrement ? 1 : -1,
			currentValue,
			event,
			reason: this.reason,
			modifiers,
		});
	}

	/**
	 * Applies text the user typed and didn't commit, without a direction (so it isn't snapped as a
	 * step), before a press steps from it: the next step starts from the typed number, even when the
	 * stored value was clamped. A canceled change leaves the typed text on display.
	 */
	#applyTypedText(event: StepperInput<T>["event"]) {
		const root = this.root;
		this.#stepFrom = null;
		if (!root.hasManualInput) {
			// Nothing typed: a canceled step must not commit a value left from an earlier change.
			root.resetLastChanged(untrack(() => root.value));
			return;
		}
		const text = untrack(() => root.inputValue);
		root.releaseText();
		const parsed = untrack(() => parseNumber(root.platform.locale, text, root.locale, root.format));
		if (parsed !== null) {
			const details = createChangeEventDetails(this.reason, event);
			root.setValue(parsed, details);
			if (!details.isCanceled) {
				this.#stepFrom = parsed;
			}
		}
	}

	// 4. Intents
	/**
	 * A click (the platform filters prevented ones). A click a press already handled, or the click a
	 * touch hold synthesizes, is skipped; a keyboard or assistive click steps once and commits.
	 */
	click = (input: StepperInput<T>, source: StepperClickSource): void => {
		if (!untrack(() => this.interactive) || this.pressAndHold.shouldSkipClick(source)) {
			return;
		}
		const root = this.root;
		this.#applyTypedText(input.event);
		const previous = this.#stepFrom ?? untrack(() => root.value);
		this.#step(input);
		const committed = root.committedValue;
		if (committed !== previous) {
			root.commit(committed, this.reason, input.event);
		}
	};

	/**
	 * A primary pointer press (the platform filters other buttons and prevented events). A mouse
	 * press moves focus to the input (`focusInput`) so keys keep working; a touch-like one doesn't,
	 * as it would open the software keyboard. Then the hold starts. Returns whether it did.
	 */
	pointerDown = (input: StepperInput<T>, press: PointerPress, focusInput: () => void): boolean => {
		if (!untrack(() => this.interactive)) {
			return false;
		}
		const root = this.root;
		this.#applyTypedText(input.event);
		// The result of this hold: until a step stores a value, the release commits the current one.
		root.resetLastChanged();
		if (!isTouchLikePointerType(press.pointerType)) {
			focusInput();
		}
		this.pressAndHold.pointerDown(press, input);
		return true;
	};
}
