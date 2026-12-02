// OTPField's pure decisions: how a value is normalized (the characters a validation type accepts,
// whitespace, the custom normalizer, the slot count) and edited, and what a key in a slot does.

/** The characters an OTP accepts: digits, letters, both, or anything (`none`). */
export type OTPValidationType = "numeric" | "alpha" | "alphanumeric" | "none";

/** What a validation type checks and asks for. */
export interface OTPValidation {
	/** The `pattern` each slot validates. */
	readonly slotPattern: string;
	/** The `pattern` the whole value validates, for `length` characters. */
	readonly getRootPattern: (length: number) => string;
	/** The characters this validation removes. */
	readonly regexp: RegExp;
	/** The software keyboard to ask for. */
	readonly inputMode: "numeric" | "text";
}

const OTP_VALIDATIONS: Record<Exclude<OTPValidationType, "none">, OTPValidation> = {
	numeric: {
		slotPattern: "\\d{1}",
		getRootPattern: (length) => `\\d{${length}}`,
		regexp: /[^\d]/g,
		inputMode: "numeric",
	},
	alpha: {
		slotPattern: "[a-zA-Z]{1}",
		getRootPattern: (length) => `[a-zA-Z]{${length}}`,
		regexp: /[^a-zA-Z]/g,
		inputMode: "text",
	},
	alphanumeric: {
		slotPattern: "[a-zA-Z0-9]{1}",
		getRootPattern: (length) => `[a-zA-Z0-9]{${length}}`,
		regexp: /[^a-zA-Z0-9]/g,
		inputMode: "text",
	},
};

/** The validation of `validationType`, or `null` for `none`. */
export function getOTPValidation(validationType: OTPValidationType): OTPValidation | null {
	if (validationType === "none") {
		return null;
	}
	return OTP_VALIDATIONS[validationType];
}

/** Removes every whitespace character. */
export function stripOTPWhitespace(value: string | null | undefined): string {
	return (value ?? "").replace(/\s/g, "");
}

function applyOTPValidation(value: string, validation: OTPValidation | null): string {
	return validation ? value.replace(validation.regexp, "") : value;
}

/**
 * Normalizes user-entered OTP text by stripping whitespace, applying validation and custom
 * normalization, and clamping the final value to the configured slot count. Also says whether
 * any character was rejected on the way.
 */
export function normalizeOTPValueWithDetails(
	value: string | null | undefined,
	length: number,
	validationType: OTPValidationType,
	normalizeValue?: (value: string) => string,
): readonly [value: string, didRejectCharacters: boolean] {
	const strippedValue = stripOTPWhitespace(value);
	const validation = getOTPValidation(validationType);
	let normalizedValue = applyOTPValidation(strippedValue, validation);
	let didRejectCharacters = strippedValue.length > normalizedValue.length;

	if (normalizeValue) {
		const customNormalizedValue = normalizeValue(normalizedValue);
		didRejectCharacters ||= normalizedValue.length > customNormalizedValue.length;
		normalizedValue = applyOTPValidation(customNormalizedValue, validation);
		didRejectCharacters ||= customNormalizedValue.length > normalizedValue.length;
	}

	// Sliced by code points, so a character outside the BMP never splits across slots.
	const maxLength = length < 0 ? 0 : length;
	const normalizedCharacters = Array.from(normalizedValue);

	return [
		normalizedCharacters.slice(0, maxLength).join(""),
		didRejectCharacters || normalizedCharacters.length > maxLength,
	];
}

/** {@link normalizeOTPValueWithDetails}, the value only. */
export function normalizeOTPValue(
	value: string | null | undefined,
	length: number,
	validationType: OTPValidationType,
	normalizeValue?: (value: string) => string,
): string {
	return normalizeOTPValueWithDetails(value, length, validationType, normalizeValue)[0];
}

/**
 * Replaces characters starting at the slot `index`, then normalizes the whole value again, so a
 * paste or a multi-character edit stays contiguous and within `length`.
 */
export function replaceOTPValue(
	currentValue: string,
	index: number,
	nextValue: string,
	length: number,
	validationType: OTPValidationType,
	normalizeValue?: (value: string) => string,
): string {
	const normalizedValue = normalizeOTPValue(nextValue, length, validationType, normalizeValue);
	const prefix = currentValue.slice(0, index);
	const suffix = currentValue.slice(index + normalizedValue.length);
	return normalizeOTPValue(
		`${prefix}${normalizedValue}${suffix}`,
		length,
		validationType,
		normalizeValue,
	);
}

/** Removes the character at `index`; the characters after it move one slot back. */
export function removeOTPCharacter(currentValue: string, index: number): string {
	if (index < 0 || index >= currentValue.length) {
		return currentValue;
	}
	return `${currentValue.slice(0, index)}${currentValue.slice(index + 1)}`;
}

/** A key press in a slot, as the platform reports it. */
export interface OTPKeyInput {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly altKey: boolean;
	/** Whether the slot's whole text is selected. */
	readonly fullSelection: boolean;
}

/** The slot a key was pressed in and the field around it. */
export interface OTPKeyContext {
	readonly index: number;
	readonly length: number;
	/** The OTP value. */
	readonly value: string;
	readonly rtl: boolean;
	readonly readOnly: boolean;
}

/**
 * What a key does: move focus to a slot (`null`: the key is handled but focus stays), or change
 * the value and then focus a slot.
 */
export type OTPKeyAction =
	| { readonly type: "focus"; readonly index: number | null }
	| { readonly type: "change"; readonly value: string; readonly focus: number };

/**
 * The action of a key pressed in a slot, or `null` for a key the slot leaves to the browser
 * (typing a new character, Tab). Arrows move one slot (Left and Right swap in rtl), to the first
 * slot or the end of the value with Ctrl or Cmd; Home and ArrowUp go to the first slot, End and
 * ArrowDown to the end of the value (the first empty slot). A read-only field only navigates.
 * Backspace removes the slot's character (or the previous one from an empty slot) and moves back,
 * all of them with Ctrl or Cmd; Delete removes the slot's character in place. Retyping a slot's
 * selected character moves on without a change.
 */
export function getOTPKeyAction(input: OTPKeyInput, context: OTPKeyContext): OTPKeyAction | null {
	const { key } = input;
	const { index, length, value } = context;
	const firstIndex = 0;
	const lastIndex = Math.max(length - 1, firstIndex);
	const endTargetIndex = Math.min(value.length, lastIndex);
	const hasBoundaryModifier = (input.ctrlKey || input.metaKey) && !input.altKey;
	const previousKey = context.rtl ? "ArrowRight" : "ArrowLeft";
	const nextKey = context.rtl ? "ArrowLeft" : "ArrowRight";

	if (key === previousKey) {
		return {
			type: "focus",
			index: hasBoundaryModifier ? firstIndex : Math.max(firstIndex, index - 1),
		};
	}
	if (key === nextKey) {
		return {
			type: "focus",
			index: hasBoundaryModifier ? endTargetIndex : Math.min(lastIndex, index + 1),
		};
	}
	if (key === "Home" || key === "ArrowUp") {
		return { type: "focus", index: firstIndex };
	}
	if (key === "End" || key === "ArrowDown") {
		return { type: "focus", index: endTargetIndex };
	}
	if (context.readOnly) {
		return null;
	}
	if (key === "Backspace" && hasBoundaryModifier) {
		return { type: "change", value: "", focus: firstIndex };
	}
	if (key === "Delete") {
		return { type: "change", value: removeOTPCharacter(value, index), focus: index };
	}
	const slotValue = value[index] ?? "";
	if (key.length === 1 && input.fullSelection && slotValue === key) {
		return { type: "focus", index: index < length - 1 ? index + 1 : null };
	}
	if (key === "Backspace") {
		const targetIndex = Math.max(firstIndex, index - 1);
		const deleteIndex = slotValue === "" ? targetIndex : index;
		return { type: "change", value: removeOTPCharacter(value, deleteIndex), focus: targetIndex };
	}
	return null;
}
