// The pure rules of a roving tab stop: the keys it moves with, the modifiers that stop it, a text
// field keeping its caret's keys, and the step one key makes along its orientation.
import {
	type DisabledIndices,
	findNonDisabledIndex,
	getMaxIndex,
	getMinIndex,
	isIndexOutOfBounds,
	type NavigableList,
} from "../collection/index.js";
import type { KeyInput, Orientation, TextDirection } from "../kernel/index.js";

const ARROW_UP = "ArrowUp";
const ARROW_DOWN = "ArrowDown";
const ARROW_LEFT = "ArrowLeft";
const ARROW_RIGHT = "ArrowRight";
const HOME = "Home";
const END = "End";

/** The keys a roving tab stop moves with: the arrows, and Home and End where it allows them. */
export const ROVING_KEYS: readonly string[] = [
	ARROW_UP,
	ARROW_DOWN,
	ARROW_LEFT,
	ARROW_RIGHT,
	HOME,
	END,
];

/** The axes a roving tab stop's arrows move along: one, or both. */
export type RovingOrientation = Orientation | "both";

/**
 * Whether a composite widget (a toolbar, a menubar) acts on the key: an arrow, Home or End. A
 * popup inside one keeps these keys from reaching it.
 */
export function isCompositeKey(key: string): boolean {
	return ROVING_KEYS.indexOf(key) !== -1 || key === "Home" || key === "End";
}

/** The modifier keys that stop a roving tab stop's step unless it allows them. */
const MODIFIER_KEYS = ["Shift", "Control", "Alt", "Meta"] as const;
/** A modifier key a roving tab stop may allow. */
export type ModifierKey = (typeof MODIFIER_KEYS)[number];

/**
 * The text field a key comes from, when it is one (web: an enabled `<input>` with a caret, or a
 * `<textarea>`): the caret decides whether an arrow moves it or leaves the field.
 */
export interface CaretPosition {
	/** Where the selection starts, `null` for a field without one. */
	readonly selectionStart: number | null;
	/** Where the selection ends. */
	readonly selectionEnd: number | null;
	/** The length of the field's value. */
	readonly length: number;
	/**
	 * The field's own text direction, which can differ from the group's (a left-to-right email
	 * field in a right-to-left group); read only when an arrow along a row could move the caret.
	 * `null` when the field resolves its direction per paragraph, or unset: the group's then counts.
	 */
	readonly direction?: (() => TextDirection | null) | undefined;
}

/** What the platform knows about a key on a roving tab stop, passed with it. */
export interface RovingKeySource {
	/** The text field the key comes from, or `null` when it doesn't come from one. */
	readonly textInput: CaretPosition | null;
}

/** What a roving tab stop's step reads besides the key. */
export interface RovingStepOptions {
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: boolean;
	/** The modifier keys that don't stop the step while held. */
	readonly modifierKeys: readonly ModifierKey[];
	/** The axes the arrows move along. @default "both" */
	readonly orientation?: RovingOrientation | undefined;
	/** Whether the arrows wrap around the ends. @default true */
	readonly loopFocus?: boolean | undefined;
	/** Whether Home and End move to the first and last item. @default false */
	readonly homeAndEnd?: boolean | undefined;
	/**
	 * The indices the step skips, decided by the component. Given one, items disabled only through
	 * `aria-disabled` stay reachable.
	 */
	readonly disabledIndices?: DisabledIndices | undefined;
}

/** Whether a modifier the roving tab stop doesn't allow is held. */
function isModifierKeySet(input: KeyInput, allowed: readonly ModifierKey[]): boolean {
	const held: Record<ModifierKey, boolean> = {
		Shift: input.shiftKey,
		Control: input.ctrlKey,
		Alt: input.altKey,
		Meta: input.metaKey,
	};
	return MODIFIER_KEYS.some((key) => allowed.indexOf(key) === -1 && held[key]);
}

/**
 * Whether a text field keeps a key for its caret: while Shift selects or text is selected, while
 * the caret is inside the text, and until the caret reaches the end it moves toward. Along a row,
 * the caret's ends follow the field's own text direction when it has one.
 */
function textInputKeepsKey(
	input: KeyInput,
	field: CaretPosition,
	forwardKey: string,
	backwardKey: string,
	horizontal: boolean,
): boolean {
	const { selectionStart, selectionEnd, length } = field;
	if (
		selectionStart == null ||
		input.shiftKey ||
		selectionStart !== selectionEnd ||
		(selectionStart > 0 && selectionStart < length)
	) {
		return true;
	}
	let caretForwardKey = forwardKey;
	let caretBackwardKey = backwardKey;
	if (horizontal && length > 0 && (input.key === ARROW_LEFT || input.key === ARROW_RIGHT)) {
		const direction = field.direction?.() ?? null;
		if (direction !== null) {
			caretForwardKey = direction === "rtl" ? ARROW_LEFT : ARROW_RIGHT;
			caretBackwardKey = direction === "rtl" ? ARROW_RIGHT : ARROW_LEFT;
		}
	}
	if (input.key !== caretBackwardKey && selectionStart < length) {
		return true;
	}
	return input.key !== caretForwardKey && selectionStart > 0;
}

/**
 * The index a key moves a roving tab stop's highlight to from `highlightedIndex`: the arrows along
 * its orientation (Left and Right swap in right-to-left text), Home and End where allowed,
 * wrapping around the ends with `loopFocus` and skipping the items navigation skips. `null` when
 * the key moves nothing; a key that moves the highlight has its default prevented.
 */
export function getRovingStep(
	input: KeyInput,
	highlightedIndex: number,
	list: NavigableList,
	options: RovingStepOptions,
	source: RovingKeySource,
): number | null {
	const { key } = input;
	const orientation = options.orientation ?? "both";
	const homeAndEnd = options.homeAndEnd ?? false;
	const isHomeOrEnd = key === HOME || key === END;
	if (
		ROVING_KEYS.indexOf(key) === -1 ||
		(isHomeOrEnd && !homeAndEnd) ||
		isModifierKeySet(input, options.modifierKeys)
	) {
		return null;
	}
	const horizontalForwardKey = options.rtl ? ARROW_LEFT : ARROW_RIGHT;
	const horizontalBackwardKey = options.rtl ? ARROW_RIGHT : ARROW_LEFT;
	const vertical = orientation === "vertical";
	if (
		source.textInput != null &&
		textInputKeepsKey(
			input,
			source.textInput,
			vertical ? ARROW_DOWN : horizontalForwardKey,
			vertical ? ARROW_UP : horizontalBackwardKey,
			!vertical,
		)
	) {
		return null;
	}
	const { disabledIndices } = options;
	const minIndex = getMinIndex(list, disabledIndices);
	const maxIndex = getMaxIndex(list, disabledIndices);
	const isForwardKey =
		(orientation !== "vertical" && key === horizontalForwardKey) ||
		(orientation !== "horizontal" && key === ARROW_DOWN);
	const isBackwardKey =
		(orientation !== "vertical" && key === horizontalBackwardKey) ||
		(orientation !== "horizontal" && key === ARROW_UP);
	let nextIndex = highlightedIndex;
	if (key === HOME) {
		nextIndex = minIndex;
	} else if (key === END) {
		nextIndex = maxIndex;
	} else if (isForwardKey || isBackwardKey) {
		const loopFocus = options.loopFocus ?? true;
		if (loopFocus && isForwardKey && highlightedIndex === maxIndex) {
			nextIndex = minIndex;
		} else if (loopFocus && isBackwardKey && highlightedIndex === minIndex) {
			nextIndex = maxIndex;
		} else {
			nextIndex = findNonDisabledIndex(list, highlightedIndex, isBackwardKey, disabledIndices);
		}
	}
	return nextIndex === highlightedIndex || isIndexOutOfBounds(list.size, nextIndex)
		? null
		: nextIndex;
}
