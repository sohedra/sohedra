import { DEV } from "esm-env";

import type { TextInputFacts } from "../../foundation/form/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	warn,
} from "../../foundation/kernel/index.js";
import {
	getOTPKeyAction,
	normalizeOTPValueWithDetails,
	removeOTPCharacter,
	replaceOTPValue,
} from "./otp-field-rules.js";
import type {
	OTPFieldEntryReason,
	InputChange,
	OTPFieldSlotUpdate,
	OTPFieldTextEntryView,
	OTPFieldTextEntryDeps,
	OTPKeyFacts,
} from "./otp-field-types.js";

const NOT_PREVENTED: TextInputFacts = { prevented: false };

/**
 * Text entry in OTPField's slots, turned into value changes: text entered in a slot (typed,
 * composed or pasted) replaces the slots from there on, a key navigates or deletes, and browser
 * autofill of the hidden input replaces the whole value. Each change that goes through queues
 * focus on the slot it leads to. Each method is an intent the platform calls with its event's facts.
 */
export class OTPFieldTextEntry<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #store: OTPFieldTextEntryView<T>;

	/** Pure: reads nothing until an intent runs. */
	constructor(deps: OTPFieldTextEntryDeps<T>) {
		this.#store = deps.root;
	}

	// 4. Intents
	/**
	 * The slot at `index` reports its text changed to `text`. A prevented change, or one in a field
	 * that isn't interactive, shows the slot's character again; text being composed is held by the
	 * platform until the composition ends (when the platform calls this again, not composing);
	 * other text is entered (see `enter`).
	 */
	input = (
		index: number,
		text: string,
		event: PlatformEvent<T, InputChange>,
		source: TextInputFacts,
	): OTPFieldSlotUpdate => {
		if (source.prevented || !this.#store.interactive) {
			return "show";
		}
		if (source.composing) {
			return "buffer";
		}
		return this.enter(index, text, REASONS.inputChange, event) ? "select" : "show";
	};

	/**
	 * A clipboard paste in the slot at `index`: entered from there on (see `enter`). A paste the
	 * field takes is never applied by the platform: `prevent` is called before it is entered. A
	 * prevented paste, a field that isn't interactive and a clipboard the platform could not read
	 * (`pasted` is `null`, with a development warning) are left to the platform: returns `null`.
	 */
	clipboardPaste = (
		index: number,
		pasted: string | null,
		event: PlatformEvent<T, typeof REASONS.inputPaste>,
		source: TextInputFacts,
		prevent: () => void,
	): Exclude<OTPFieldSlotUpdate, "buffer"> | null => {
		if (source.prevented || !this.#store.interactive) {
			return null;
		}
		if (pasted === null) {
			if (DEV) {
				warn("<OTPField.Input> could not read clipboard text during paste handling.");
			}
			return null;
		}
		prevent();
		return this.enter(index, pasted, REASONS.inputPaste, event) ? "select" : "show";
	};

	/**
	 * Text entered in the slot at `index` (typed, composed or pasted), as the slot now holds it.
	 * Rejected characters are reported first. Typing that leaves no character clears the slot;
	 * typing only rejected characters keeps it, and an empty or fully rejected paste changes
	 * nothing. Returns whether the slot must show its own character again, selected (typing only
	 * rejected characters into a filled slot).
	 */
	enter = (
		index: number,
		raw: string,
		reason: OTPFieldEntryReason,
		event: PlatformEvent<T, OTPFieldEntryReason>,
	): boolean => {
		const store = this.#store;
		const length = store.length;
		const [characters, rejected] = normalizeOTPValueWithDetails(
			raw,
			length,
			store.validationType,
			store.normalizeValue,
		);
		if (rejected) {
			store.reportInvalid(raw, reason, event);
		}
		const value = store.value;
		if (characters === "") {
			if (reason !== REASONS.inputChange) {
				return false;
			}
			if (raw === "") {
				store.setValue(
					removeOTPCharacter(value, index),
					createChangeEventDetails(REASONS.inputClear, event),
				);
				return false;
			}
			return (value[index] ?? "") !== "";
		}
		const committed = store.setValue(
			replaceOTPValue(value, index, characters, length, store.validationType, store.normalizeValue),
			createChangeEventDetails(reason, event),
		);
		if (committed !== null) {
			store.queueFocus(Math.min(index + characters.length, length - 1), committed);
		}
		return false;
	};

	/**
	 * Browser autofill (or a password manager) set the hidden input to `raw`: it replaces the whole
	 * value, and focus goes to the last filled slot. Ignored while disabled or read-only, and when
	 * prevented.
	 */
	autofill = (
		raw: string,
		event: PlatformEvent<T, InputChange>,
		source: TextInputFacts = NOT_PREVENTED,
	): void => {
		const store = this.#store;
		if (source.prevented || !store.interactive) {
			return;
		}
		const [normalized, rejected] = normalizeOTPValueWithDetails(
			raw,
			store.length,
			store.validationType,
			store.normalizeValue,
		);
		if (rejected) {
			store.reportInvalid(raw, REASONS.inputChange, event);
		}
		const committed = store.inputValue(
			normalized,
			createChangeEventDetails(REASONS.inputChange, event),
		);
		if (committed) {
			store.queueFocus(committed.length - 1, committed);
		}
	};

	/**
	 * The one text field under every slot (`fieldElement`) holds `text`, which replaces the whole
	 * value. Its caret stays after the value, so a whole code that was added there takes the value's
	 * place. Returns whether the field may keep `text`: `false` when it must show the value again.
	 */
	fieldInput = (
		text: string,
		event: PlatformEvent<T, OTPFieldEntryReason>,
		reason: OTPFieldEntryReason = REASONS.inputChange,
	): boolean => {
		const store = this.#store;
		if (store.interactive) {
			const { length, value } = store;
			const normalize = (raw: string) =>
				normalizeOTPValueWithDetails(raw, length, store.validationType, store.normalizeValue);
			const added = text.startsWith(value) ? text.slice(value.length) : text;
			const entered = normalize(added)[0].length === length ? added : text;
			const [normalized, rejected] = normalize(entered);
			if (rejected) {
				store.reportInvalid(entered, reason, event);
			}
			const isShorter = normalized.length < value.length;
			store.setValue(
				normalized,
				createChangeEventDetails(isShorter ? REASONS.inputClear : reason, event),
			);
		}
		return store.value === text;
	};

	/**
	 * A key pressed in the slot at `index` (see `getOTPKeyAction`). Returns whether the field
	 * handled it: the platform then stops the key's default and propagation. A disabled field
	 * handles no key, and neither does a prevented key or one during a composition: the input
	 * method owns editing until it ends, even for keys with real names (Backspace).
	 */
	keyDown = (
		index: number,
		key: OTPKeyFacts,
		event: PlatformEvent<T, typeof REASONS.keyboard>,
		source: TextInputFacts = NOT_PREVENTED,
	): boolean => {
		const store = this.#store;
		if (source.prevented || source.composing) {
			return false;
		}
		if (store.disabled) {
			return false;
		}
		const action = getOTPKeyAction(key, {
			index,
			length: store.length,
			value: store.value,
			rtl: store.rtl,
			readOnly: store.readOnly,
		});
		if (!action) {
			return false;
		}
		if (action.type === "focus") {
			if (action.index !== null) {
				store.focusSlot(action.index);
			}
			return true;
		}
		const committed = store.setValue(
			action.value,
			createChangeEventDetails(REASONS.keyboard, event),
		);
		if (committed !== null) {
			store.queueFocus(action.focus, committed);
		}
		return true;
	};
}
