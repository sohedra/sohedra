import { DEV } from "esm-env";
import { untrack } from "svelte";

import type {
	FieldControlLink,
	FieldRootView,
	TextInputSource,
} from "../../foundation/form/index.js";
import {
	createChangeEventDetails,
	type KeyInput,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	warn,
} from "../../foundation/kernel/index.js";
import {
	formatNumber,
	hasNumberFormatRoundingOptions,
	type NumberFormatOptionsWithRounding,
	parseNumber,
	removeFloatingPointErrors,
} from "../../foundation/number/index.js";
import {
	allowedNonNumericKeys,
	isValidCharacterString,
	type KeyTarget,
	resolveKey,
	type TypingContext,
	wheelDirection,
} from "./number-field-rules.js";
import type { IncrementParams } from "./number-field-store.svelte.js";
import type {
	NumberFieldRootChangeEventDetails,
	NumberFieldRootCommitEventReason,
	StepModifiers,
} from "./number-field-types.js";

type Event<T extends PlatformTypes, Reason extends string> = PlatformEvent<T, Reason>;

/** The facts a platform passes with a wheel turn over the input. */
export interface NumberFieldWheelSource {
	/** Whether the turn is a pinch-zoom (the web's wheel with `ctrlKey`). */
	readonly zoom: boolean;
	/** Whether the input has focus. */
	readonly focused: boolean;
}

const NOT_PREVENTED: TextInputSource = { prevented: false };
const FOCUSED_WHEEL: NumberFieldWheelSource = { zoom: false, focused: true };

/** What text entry reads and calls on its number field: `NumberFieldStore` is one. */
export interface NumberFieldTextEntryView<T extends PlatformTypes = PlatformTypes> {
	readonly platform: Platform<T>;
	readonly field: FieldRootView<T>;
	readonly link: FieldControlLink<T>;
	readonly name: string | undefined;
	readonly value: number | null;
	readonly inputValue: string;
	readonly min: number | undefined;
	readonly max: number | undefined;
	readonly minWithDefault: number;
	readonly readOnly: boolean;
	readonly interactive: boolean;
	readonly allowOutOfRange: boolean;
	readonly allowWheelScrub: boolean;
	readonly format: NumberFormatOptionsWithRounding | undefined;
	readonly locale: unknown;
	readonly hasManualInput: boolean;
	readonly hasPendingCommit: boolean;
	readonly committedValue: number | null;
	stepAmount(modifiers?: StepModifiers): number;
	setValue(
		unvalidated: number | null,
		details: NumberFieldRootChangeEventDetails<T>,
		modifiers?: StepModifiers,
	): boolean;
	increment(amount: number, params: IncrementParams<T>): boolean;
	commit(
		value: number | null,
		reason: NumberFieldRootCommitEventReason,
		event: PlatformEvent<T, NumberFieldRootCommitEventReason>,
	): void;
	resetLastChanged(value?: number | null): void;
	holdText(text: string): void;
	releaseText(text?: string): void;
	syncText(): void;
}

/** What a number field's text entry is given once, when it is built. */
export interface NumberFieldTextEntryStoreDeps<T extends PlatformTypes> {
	/** The number field the text is entered into. */
	readonly root: NumberFieldTextEntryView<T>;
}

/**
 * Text entry in NumberField.Input: typing, pasting, keys, the wheel, blur, and browser autofill
 * of the hidden input. Each method is an intent the platform calls with the facts of its event.
 */
export class NumberFieldTextEntryStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #store: NumberFieldTextEntryView<T>;

	/** Pure: reads nothing until an intent runs. */
	constructor(deps: NumberFieldTextEntryStoreDeps<T>) {
		this.#store = deps.root;
	}

	/** The locale, format and range typed characters are checked against. */
	get typingContext(): TypingContext {
		const store = this.#store;
		return untrack(() => ({
			locale: store.platform.locale,
			locales: store.locale,
			format: store.format,
			minWithDefault: store.minWithDefault,
			allowOutOfRange: store.allowOutOfRange,
		}));
	}

	#parse(text: string): number | null {
		const store = this.#store;
		return untrack(() => parseNumber(store.platform.locale, text, store.locale, store.format));
	}

	// 4. Intents
	/**
	 * The user changed the text. The display keeps it (an invalid character is rejected and the
	 * text stays as it was); a parseable text proposes its number, an empty one `null`. A prevented
	 * change is ignored (a workaround the original has for React), and so is text equal to what the
	 * input shows (retyping a selected "5" as "5", or a platform reporting a written text back).
	 */
	change = (
		text: string,
		event: Event<T, typeof REASONS.inputChange>,
		source: TextInputSource = NOT_PREVENTED,
	): void => {
		const store = this.#store;
		if (source.prevented || text === untrack(() => store.inputValue)) {
			return;
		}
		if (text.trim() === "") {
			store.holdText(text);
			store.setValue(null, createChangeEventDetails(REASONS.inputClear, event));
			return;
		}
		if (!isValidCharacterString(text, allowedNonNumericKeys(this.typingContext))) {
			store.holdText(untrack(() => store.inputValue));
			return;
		}
		const parsed = this.#parse(text);
		store.holdText(text);
		if (parsed !== null) {
			store.setValue(parsed, createChangeEventDetails(REASONS.inputChange, event));
		}
	};

	/**
	 * A paste: the text is inserted at the selection, as natively. Returns the caret position after
	 * the pasted text when the result parses (the paste is applied), else `null` (ignored).
	 */
	paste = (
		pasted: string,
		target: KeyTarget,
		event: Event<T, typeof REASONS.inputPaste>,
	): number | null => {
		const store = this.#store;
		if (!store.interactive) {
			return null;
		}
		const text = untrack(() => store.inputValue);
		const start = target.selectionStart ?? text.length;
		const end = target.selectionEnd ?? start;
		const next = text.slice(0, start) + pasted + text.slice(end);
		const parsed = this.#parse(next);
		if (parsed === null) {
			return null;
		}
		store.holdText(next);
		store.setValue(parsed, createChangeEventDetails(REASONS.inputPaste, event));
		return start + pasted.length;
	};

	/**
	 * A clipboard paste. Returns the caret position after the pasted text when the paste was
	 * applied, else `null`. A paste the field takes is never applied by the platform: `prevent` is
	 * called before it applies. A prevented paste, a field that isn't interactive and a clipboard
	 * the platform could not read (`pasted` is `null`, with a development warning) are left to the
	 * platform.
	 */
	clipboardPaste = (
		pasted: string | null,
		target: KeyTarget,
		event: Event<T, typeof REASONS.inputPaste>,
		source: TextInputSource,
		prevent: () => void,
	): number | null => {
		if (source.prevented || !this.#store.interactive) {
			return null;
		}
		if (pasted === null) {
			if (DEV) {
				warn("<NumberField.Input> could not read clipboard text during paste handling.");
			}
			return null;
		}
		prevent();
		return this.paste(pasted, target, event);
	};

	/**
	 * A key press. Returns `true` when the field handled it (a step, a jump to a bound) or blocked
	 * an invalid character: the platform prevents its default and stops its propagation. A
	 * prevented key is left to the platform.
	 */
	keyDown = (
		key: KeyInput,
		target: KeyTarget,
		event: Event<T, typeof REASONS.keyboard>,
		source: TextInputSource = NOT_PREVENTED,
	): boolean => {
		const store = this.#store;
		if (source.prevented || !store.interactive) {
			return false;
		}
		// Navigation keys leave the typed text alone: only a step or a jump syncs the display.
		const hadManualInput = store.hasManualInput;
		const action = resolveKey(key, target, this.typingContext, {
			min: untrack(() => store.min),
			max: untrack(() => store.max),
		});
		if (action.type === "native") {
			return false;
		}
		if (action.type === "block") {
			return true;
		}
		// Steps start from the typed text while it isn't synced; parsing a synced (rounded) display
		// would lose precision, so then they start from the value.
		const currentValue = hadManualInput ? this.#parse(untrack(() => store.inputValue)) : null;
		store.releaseText();

		let changed: boolean;
		if (action.type === "step") {
			if (!hadManualInput) {
				// A canceled step must not commit a value left from an earlier change.
				store.resetLastChanged(untrack(() => store.value));
			}
			changed = store.increment(store.stepAmount(key), {
				direction: action.direction,
				currentValue,
				event,
				reason: REASONS.keyboard,
				modifiers: key,
			});
		} else {
			changed = store.setValue(action.value, createChangeEventDetails(REASONS.keyboard, event));
		}
		if (changed) {
			store.commit(store.committedValue, REASONS.keyboard, event);
		}
		return true;
	};

	/**
	 * A wheel turn over the input. Returns whether it stepped: the platform then prevents the page
	 * from scrolling. A pinch-zoom, or a turn while the input isn't focused, steps nothing.
	 */
	wheel = (
		deltaX: number,
		deltaY: number,
		modifiers: StepModifiers,
		event: Event<T, typeof REASONS.wheel>,
		source: NumberFieldWheelSource = FOCUSED_WHEEL,
	): boolean => {
		const store = this.#store;
		if (source.zoom || !source.focused) {
			return false;
		}
		if (!store.interactive || !untrack(() => store.allowWheelScrub)) {
			return false;
		}
		const direction = wheelDirection(deltaX, deltaY, modifiers.shiftKey ?? false);
		if (direction === null) {
			return false;
		}
		store.releaseText();
		// Each turn is a final change: it commits at once, when it changed something.
		const changed = store.increment(store.stepAmount(modifiers), {
			direction,
			event,
			reason: REASONS.wheel,
			modifiers,
		});
		if (changed) {
			store.commit(store.committedValue, REASONS.wheel, event);
		}
		return true;
	};

	/**
	 * The input lost focus (after the field's touched and focus states). Commits the typed text:
	 * parsed, rounded when the format rounds, clamped, then shown formatted.
	 *
	 * Text that commits nothing (it doesn't parse, or the change was canceled) stays on screen,
	 * except when a Field owns the control: then the input shows the value again, as the original's
	 * root does when the blur's touched and focused states re-render it.
	 */
	blur = (event: Event<T, typeof REASONS.inputBlur>): void => {
		const store = this.#store;
		if (untrack(() => store.readOnly)) {
			return;
		}
		this.#commitBlur(event);
		if (!store.field.isNull) {
			store.syncText();
		}
	};

	#commitBlur(event: Event<T, typeof REASONS.inputBlur>): void {
		const store = this.#store;
		const field = store.field;
		const value = untrack(() => store.value);
		const text = untrack(() => store.inputValue);
		const hadManualInput = store.hasManualInput;
		const hadPendingProgrammaticChange = store.hasPendingCommit;
		// The display follows the value again; text that doesn't commit stays until the value moves.
		store.releaseText();

		if (text.trim() === "") {
			const details = createChangeEventDetails(REASONS.inputClear, event);
			store.setValue(null, details);
			if (details.isCanceled) {
				return;
			}
			if (field.validationMode === "onBlur") {
				void field.commit(null);
			}
			// Blurring an empty field nobody touched commits nothing.
			if (hadManualInput || hadPendingProgrammaticChange || value !== null) {
				store.commit(null, REASONS.inputClear, event);
			}
			return;
		}

		const parsed = this.#parse(text);
		if (parsed === null) {
			return;
		}
		const format = untrack(() => store.format);
		const hasRoundingOptions = hasNumberFormatRoundingOptions(format);
		let committed: number | null;
		if (!hadManualInput && !hasRoundingOptions) {
			// The text is only the formatted value: keep the value's full precision.
			committed = value;
		} else if (hasRoundingOptions) {
			committed = removeFloatingPointErrors(store.platform.locale, parsed, format);
		} else {
			committed = parsed;
		}

		const shouldUpdateValue = value !== committed;
		const shouldCommit = hadManualInput || shouldUpdateValue || hadPendingProgrammaticChange;
		let committedValue = committed;
		if (shouldUpdateValue) {
			const details = createChangeEventDetails(REASONS.inputBlur, event);
			store.setValue(committed, details);
			if (details.isCanceled) {
				return;
			}
			committedValue = store.committedValue;
			this.#settleBlurChange(value);
		}
		if (field.validationMode === "onBlur") {
			void field.commit(committedValue);
		}
		if (shouldCommit) {
			store.commit(committedValue, REASONS.inputBlur, event);
		}
		// The display is now the formatted committed value (it may differ from the stored one when
		// a parent declined the change).
		const canonical = untrack(() =>
			formatNumber(store.platform.locale, committedValue, store.locale, format),
		);
		if (untrack(() => store.inputValue) !== canonical) {
			store.releaseText(canonical);
		}
	}

	/**
	 * After a blur stored a normalized value: unless the field validates on change, the change
	 * clears form errors and updates dirty without validating (the blur commits validation).
	 */
	#settleBlurChange(previous: number | null) {
		const store = this.#store;
		const field = store.field;
		if (
			Object.is(
				untrack(() => store.value),
				previous,
			) ||
			field.shouldValidateOnChange()
		) {
			return;
		}
		store.link.beginUserChange();
		store.link.endUserChange(false);
		field.form.clearErrors(untrack(() => store.name));
	}

	/**
	 * Browser autofill changed the hidden input to `raw` (`NaN` when emptied). Applies it as a
	 * direct entry; the stored value validates as any change does. A canceled change still clears
	 * form errors and validates the autofilled number when the field validates on change. A
	 * prevented autofill is ignored (a workaround the original has for React).
	 */
	autofill = (
		raw: number,
		event: Event<T, typeof REASONS.none>,
		source: TextInputSource = NOT_PREVENTED,
	): void => {
		const store = this.#store;
		if (source.prevented || !store.interactive) {
			return;
		}
		const parsed = Number.isNaN(raw) ? null : raw;
		const details = createChangeEventDetails(REASONS.none, event);
		store.setValue(parsed, details);
		if (!details.isCanceled) {
			return;
		}
		const field = store.field;
		field.form.clearErrors(untrack(() => store.name));
		if (field.shouldValidateOnChange()) {
			void field.commit(parsed);
		}
	};
}
