// NumberField's pure decisions: which characters and keys the input accepts and what a key does,
// which way a wheel turn steps, and a scrub area's per-move math.
import type { KeyInput, LocaleService } from "../../foundation/kernel/index.js";
import {
	ANY_MINUS_DETECT_RE,
	ANY_MINUS_RE,
	ANY_PLUS_DETECT_RE,
	ANY_PLUS_RE,
	BASE_NON_NUMERIC_SYMBOLS,
	FORMAT_CONTROL_DETECT_RE,
	getFormatParts,
	getNumberLocaleDetails,
	isNumeralChar,
	MINUS_SIGNS_WITH_ASCII,
	type NumberFormatOptionsWithRounding,
	PERCENTAGES,
	PERMILLE,
	PLUS_SIGNS_WITH_ASCII,
	SPACE_SEPARATOR_RE,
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
 * formats, plus signs, and minus signs when negatives can be entered.
 */
export function allowedNonNumericKeys(context: TypingContext): Set<string> {
	const { locale, locales, format } = context;
	const parts = getFormatParts(locale, locales, format);
	const keys = new Set<string>(BASE_NON_NUMERIC_SYMBOLS);
	const addAll = (chars: readonly string[]) => chars.forEach((char) => keys.add(char));

	// Integer formats render no decimal: the locale's must stay typeable anyway.
	let decimal: string | undefined;
	for (const part of parts) {
		if (part.type === "decimal") {
			decimal = part.value;
			break;
		}
	}
	keys.add(decimal ?? getNumberLocaleDetails(locale, locales, format).decimal);

	// Every character of every non-digit part, one by one, as the input is checked per character.
	// Compact suffixes (K, M) are left out: the parser can't reverse them.
	for (const part of parts) {
		if (
			part.type === "integer" ||
			part.type === "fraction" ||
			part.type === "exponentInteger" ||
			part.type === "compact"
		) {
			continue;
		}
		addAll(Array.from(part.value));
		if (SPACE_SEPARATOR_RE.test(part.value)) {
			keys.add(" ");
		}
	}

	const style = format?.style;
	// Variants users may type or paste although the formatter doesn't emit them.
	if (style === "percent" || (style === "unit" && format?.unit === "percent")) {
		addAll(PERCENTAGES);
	}
	if (style === "percent" || (style === "unit" && format?.unit === "permille")) {
		addAll(PERMILLE);
	}

	// Plus always; minus when negatives are valid, or out-of-range entry may underflow natively.
	addAll(PLUS_SIGNS_WITH_ASCII);
	if (context.minWithDefault < 0 || context.allowOutOfRange) {
		addAll(MINUS_SIGNS_WITH_ASCII);
	}
	return keys;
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
	let isAllowedNonNumericKey = allowed.has(key.key);

	const { decimal, currency, percentSign } = getNumberLocaleDetails(
		context.locale,
		context.locales,
		context.format,
	);

	const isAllSelected = selectionStart === 0 && selectionEnd === text.length;
	const selectionContainsIndex = (index: number) =>
		selectionStart != null &&
		selectionEnd != null &&
		index >= selectionStart &&
		index < selectionEnd;

	// One sign only: allowed with no sign yet, with everything selected, or over the existing sign.
	const signGroups = [
		[ANY_MINUS_DETECT_RE, ANY_MINUS_RE],
		[ANY_PLUS_DETECT_RE, ANY_PLUS_RE],
	] as const;
	for (const [detect, global] of signGroups) {
		if (detect.test(key.key) && Array.from(allowed).some((char) => detect.test(char))) {
			const existingIndex = text.search(global);
			const isReplacingExisting = existingIndex !== -1 && selectionContainsIndex(existingIndex);
			isAllowedNonNumericKey =
				!(ANY_MINUS_DETECT_RE.test(text) || ANY_PLUS_DETECT_RE.test(text)) ||
				isAllSelected ||
				isReplacingExisting;
		}
	}

	// One of each symbol.
	for (const symbol of [decimal, currency, percentSign]) {
		if (symbol !== undefined && key.key === symbol) {
			const symbolIndex = text.indexOf(symbol);
			isAllowedNonNumericKey =
				symbolIndex === -1 || isAllSelected || selectionContainsIndex(symbolIndex);
		}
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
