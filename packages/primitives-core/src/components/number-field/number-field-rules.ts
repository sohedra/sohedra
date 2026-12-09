// NumberField's pure decisions: which characters and keys the input accepts and what a key does,
// which way a wheel turn steps, and a scrub area's per-move math.
import type { KeyInput, LocaleService } from "../../foundation/kernel/index.js";
import {
	ANY_MINUS_DETECT_RE,
	FORMAT_CONTROL_DETECT_RE,
	getNumberLocaleDetails,
	isNumeralChar,
	type NumberFormatOptionsWithRounding,
	SIGN_RE,
} from "../../foundation/number/index.js";
import type { NumberFieldDirection } from "./number-field-types.js";

const NAVIGATE_KEYS = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter", "Escape"];

/** The locale, format and range the typed characters are checked against. */
export interface TypingContext {
	readonly locale: LocaleService;
	readonly locales: unknown;
	readonly format: NumberFormatOptionsWithRounding | undefined;
	readonly minWithDefault: number;
	readonly allowOutOfRange: boolean;
}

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

/** The input's text and selection when a key is pressed. */
export interface KeyTarget {
	readonly text: string;
	readonly selectionStart: number | null;
	readonly selectionEnd: number | null;
}

/** What a key press in the input does. */
export type KeyAction =
	/** The browser handles it (typing an accepted character, caret movement, shortcuts). */
	| { readonly type: "native" }
	/** Nothing: the key is swallowed (an invalid character). */
	| { readonly type: "block" }
	/** ArrowUp/ArrowDown: a step. */
	| { readonly type: "step"; readonly direction: -1 | 1 }
	/** Home/End with `min`/`max`: jump to the bound. */
	| { readonly type: "boundary"; readonly value: number };

/** The range a Home or End key jumps to. */
export interface KeyBounds {
	readonly min: number | undefined;
	readonly max: number | undefined;
}

/** Decides what a key press in the input does. */
export function resolveKey(
	key: KeyInput,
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

/** The axis a scrub area reads. */
export type ScrubDirection = "horizontal" | "vertical";

/** One pointer move of a scrub: the movement accumulated so far and what this move does. */
export interface ScrubMove {
	/** The movement accumulated towards the next step (reset after a step). */
	readonly cumulative: number;
	/**
	 * The signed amount of steps this move makes (up or right is positive), or `null` when the
	 * accumulated movement is still below the sensitivity.
	 */
	readonly steps: number | null;
}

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
