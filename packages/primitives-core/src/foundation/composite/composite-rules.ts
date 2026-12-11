import {
	findNonDisabledIndex,
	getMaxIndex,
	getMinIndex,
	isIndexOutOfBounds,
} from "../collection/collection-rules.js";
// The pure rules of a roving tab stop: the keys it moves with, the modifiers that stop it, a text
// field keeping its caret's keys, and the step one key makes along its orientation.
import type { NavigableList } from "../collection/index.js";
import type { KeyFacts } from "../kernel/index.js";
import type {
	ModifierKey,
	CaretPosition,
	RovingKeyFacts,
	RovingStepOptions,
} from "./composite-types.js";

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

/** The modifier keys that stop a roving tab stop's step unless it allows them. */
const MODIFIER_KEYS: readonly ModifierKey[] = ["Shift", "Control", "Alt", "Meta"];

/** Whether a modifier the roving tab stop doesn't allow is held. */
function isModifierKeySet(input: KeyFacts, allowed: readonly ModifierKey[]): boolean {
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
	input: KeyFacts,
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
		const direction = field.direction ?? null;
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
	input: KeyFacts,
	highlightedIndex: number,
	list: NavigableList,
	options: RovingStepOptions,
	source: RovingKeyFacts,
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
