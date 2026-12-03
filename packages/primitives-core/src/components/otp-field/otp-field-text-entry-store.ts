import { DEV } from "esm-env";
import { untrack } from "svelte";

import type { TextInputSource } from "../../foundation/form/index.js";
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
	type OTPKeyInput,
	type OTPValidationType,
	removeOTPCharacter,
	replaceOTPValue,
} from "./otp-field-rules.js";
import type { OTPFieldEntryReason, OTPFieldRootChangeEventDetails } from "./otp-field-types.js";

type InputChange = typeof REASONS.inputChange;

/**
 * What the platform does with a slot after a text event: show the slot's character again, show
 * it and select it, or keep showing the text being composed (the platform holds it).
 */
export type OTPFieldSlotUpdate = "show" | "select" | "buffer";

const NOT_PREVENTED: TextInputSource = { prevented: false };

/** What text entry reads and calls on its OTP field: `OTPFieldStore` is one. */
export interface OTPFieldTextEntryView<T extends PlatformTypes = PlatformTypes> {
	readonly length: number;
	readonly value: string;
	readonly validationType: OTPValidationType;
	readonly normalizeValue: ((value: string) => string) | undefined;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly interactive: boolean;
	readonly rtl: boolean;
	setValue(next: string, details: OTPFieldRootChangeEventDetails<T>): string | null;
	inputValue(next: string, details: OTPFieldRootChangeEventDetails<T>): string | null;
	reportInvalid(
		raw: string,
		reason: OTPFieldEntryReason,
		event: PlatformEvent<T, OTPFieldEntryReason>,
	): void;
	focusSlot(index: number): void;
	queueFocus(index: number, value: string): void;
}

/** What an OTP field's text entry is given once, when it is built. */
export interface OTPFieldTextEntryStoreDeps<T extends PlatformTypes> {
	/** The OTP field the text is entered into. */
	readonly root: OTPFieldTextEntryView<T>;
}

/**
 * Text entry in OTPField's slots, turned into value changes: text entered in a slot (typed,
 * composed or pasted) replaces the slots from there on, a key navigates or deletes, and browser
 * autofill of the hidden input replaces the whole value. Each change that goes through queues
 * focus on the slot it leads to. Each method is an intent the platform calls with its event's facts.
 */
export class OTPFieldTextEntryStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #store: OTPFieldTextEntryView<T>;

	/** Pure: reads nothing until an intent runs. */
	constructor(deps: OTPFieldTextEntryStoreDeps<T>) {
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
		source: TextInputSource,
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
		source: TextInputSource,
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
		return untrack(() => {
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
				replaceOTPValue(
					value,
					index,
					characters,
					length,
					store.validationType,
					store.normalizeValue,
				),
				createChangeEventDetails(reason, event),
			);
			if (committed !== null) {
				store.queueFocus(Math.min(index + characters.length, length - 1), committed);
			}
			return false;
		});
	};

	/**
	 * Browser autofill (or a password manager) set the hidden input to `raw`: it replaces the whole
	 * value, and focus goes to the last filled slot. Ignored while disabled or read-only, and when
	 * prevented.
	 */
	autofill = (
		raw: string,
		event: PlatformEvent<T, InputChange>,
		source: TextInputSource = NOT_PREVENTED,
	): void => {
		const store = this.#store;
		if (source.prevented || !store.interactive) {
			return;
		}
		untrack(() => {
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
		});
	};

	/**
	 * A key pressed in the slot at `index` (see `getOTPKeyAction`). Returns whether the field
	 * handled it: the platform then stops the key's default and propagation. A disabled field
	 * handles no key, and neither does a prevented key or one during a composition: the input
	 * method owns editing until it ends, even for keys with real names (Backspace).
	 */
	keyDown = (
		index: number,
		key: OTPKeyInput,
		event: PlatformEvent<T, typeof REASONS.keyboard>,
		source: TextInputSource = NOT_PREVENTED,
	): boolean => {
		const store = this.#store;
		if (source.prevented || source.composing) {
			return false;
		}
		return untrack(() => {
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
		});
	};
}
