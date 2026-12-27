// NumberField's pure decisions: which characters and keys the input accepts and what a key does,
// which way a wheel turn steps, and a scrub area's per-move math.
import type { KeyFacts } from "../../foundation/kernel/index.js";
import {
	ANY_MINUS_DETECT_RE,
	FORMAT_CONTROL_DETECT_RE,
	getNumberLocaleDetails,
	isNumeralChar,
	SIGN_RE,
} from "../../foundation/number/index.js";
import type {
	KeyAction,
	KeyBounds,
	KeyTarget,
	NumberFieldDirection,
	NumberRange,
	ScrubDirection,
	ScrubMove,
	TypingContext,
} from "./number-field-types.js";

const NAVIGATE_KEYS = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter", "Escape"];

/**
 * The non-digit characters the field accepts: separators, every non-digit symbol the format
 * renders (currency, units, literals, exponent), percent and permille variants for percent
 * formats, plus signs, and minus signs (and an accounting format's parentheses) when negatives can
 * be entered or out-of-range entry may underflow natively.
 */
export function allowedNonNumericKeys(context: TypingContext): ReadonlySet<string> {
	const details = getNumberLocaleDetails(context.locale, context.locales, context.format);
	return new Set(
		context.minWithDefault < 0 || context.allowOutOfRange ? details.signedKeys : details.keys,
	);
}

/** Whether every character of `text` may be typed into the field. */
export function isValidCharacterString(text: string, allowed: ReadonlySet<string>): boolean {
	return Array.from(text).every(
		(char) =>
			isNumeralChar(char) ||
			ANY_MINUS_DETECT_RE.test(char) ||
			allowed.has(char) ||
			// Bidi and format controls are stripped by the parser.
			FORMAT_CONTROL_DETECT_RE.test(char),
	);
}

/** Decides what a key press in the input does. */
export function resolveKey(
	key: KeyFacts,
	target: KeyTarget,
	context: TypingContext,
	bounds: KeyBounds,
): KeyAction {
	const allowed = allowedNonNumericKeys(context);
	const { text, selectionStart, selectionEnd } = target;
	let isAllowedNonNumericKey = key.key.length === 1 && allowed.has(key.key);

	// A sign or a symbol the format shows once is typed only where none is yet, or over the
	// existing one in the selection.
	const { decimal, symbols } = getNumberLocaleDetails(
		context.locale,
		context.locales,
		context.format,
	);
	const isSign = SIGN_RE.test(key.key);
	if (
		isAllowedNonNumericKey &&
		(isSign || [decimal, symbols.currency, symbols.percentSign].indexOf(key.key) !== -1)
	) {
		const index = isSign ? text.search(SIGN_RE) : text.indexOf(key.key);
		isAllowedNonNumericKey =
			index < 0 ||
			(selectionStart != null &&
				selectionEnd != null &&
				selectionStart <= index &&
				index < selectionEnd);
	}

	// Alt+ArrowUp/ArrowDown steps by `smallStep`: alt isn't a bypass for the step keys.
	const isStepKey = key.key === "ArrowUp" || key.key === "ArrowDown";
	if (
		key.composing ||
		(key.altKey && !isStepKey) ||
		key.ctrlKey ||
		key.metaKey ||
		isAllowedNonNumericKey ||
		isNumeralChar(key.key) ||
		NAVIGATE_KEYS.indexOf(key.key) !== -1
	) {
		return { type: "native" };
	}

	let boundary: number | null = null;
	if (key.key === "Home" && bounds.min != null) {
		boundary = bounds.min;
	} else if (key.key === "End" && bounds.max != null) {
		boundary = bounds.max;
	}

	// Other named keys (PageUp, Insert, F-keys, Home/End without a bound) stay native.
	if (key.key.length > 1 && !isStepKey && boundary === null) {
		return { type: "native" };
	}
	if (isStepKey) {
		return { type: "step", direction: key.key === "ArrowUp" ? 1 : -1 };
	}
	if (boundary !== null) {
		return { type: "boundary", value: boundary };
	}
	return { type: "block" };
}

/**
 * Whether a wheel turn steps, and which way: vertical turns step (up increments); a horizontal
 * one scrolls the page instead, except with shift, which some browsers deliver on the horizontal
 * axis. Touchpad noise on the cross axis doesn't count.
 */
export function wheelDirection(
	deltaX: number,
	deltaY: number,
	shiftKey: boolean,
): NumberFieldDirection | null {
	const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);
	const delta = shiftKey && isHorizontal ? deltaX : deltaY;
	if (delta === 0 || (!shiftKey && isHorizontal)) {
		return null;
	}
	return delta > 0 ? -1 : 1;
}

// The scrub area's per-move math: pure, called on every pointer move.

/**
 * Accumulates a pointer move along `direction`; once the accumulated movement reaches
 * `pixelSensitivity`, the move steps by its own movement (up for a vertical move upwards).
 */
export function scrubMove(
	cumulative: number,
	movementX: number,
	movementY: number,
	direction: ScrubDirection,
	pixelSensitivity: number,
): ScrubMove {
	const next = cumulative + (direction === "vertical" ? movementY : movementX);
	if (Math.abs(next) < pixelSensitivity) {
		return { cumulative: next, steps: null };
	}
	return { cumulative: 0, steps: direction === "vertical" ? -movementY : movementX };
}

/**
 * The virtual cursor's coordinate after it moved, wrapped to the opposite edge when its center
 * crossed the `[low, high]` bound.
 */
export function wrapCursorCoordinate(
	coordinate: number,
	halfSize: number,
	low: number,
	high: number,
): number {
	if (coordinate + halfSize < low) {
		return high - halfSize;
	}
	if (coordinate + halfSize > high) {
		return low - halfSize;
	}
	return coordinate;
}

/** How far off a whole number of steps still counts as one: what floating point adds to 0.3 / 0.1. */
const STEP_TOLERANCE = 1e-7;
/** The same for a large number of steps, as a part of it: 9024745.04 / 0.01. */
const RELATIVE_STEP_TOLERANCE = 4 * Number.EPSILON;

/**
 * The rule of a native number input that `value` breaks, for a platform without one: its range, or
 * its steps, which count from an explicit `min` only.
 */
export function numberMismatch(
	value: number | null,
	{ min, max, step }: NumberRange,
): "rangeOverflow" | "rangeUnderflow" | "stepMismatch" | undefined {
	if (value === null) {
		return undefined;
	}
	if (min !== undefined && value < min) {
		return "rangeUnderflow";
	}
	if (max !== undefined && value > max) {
		return "rangeOverflow";
	}
	if (min === undefined || step === "any") {
		return undefined;
	}
	const steps = (value - min) / (step ?? 1);
	const tolerance = Math.max(STEP_TOLERANCE, Math.abs(steps) * RELATIVE_STEP_TOLERANCE);
	return Math.abs(steps - Math.round(steps)) > tolerance ? "stepMismatch" : undefined;
}
