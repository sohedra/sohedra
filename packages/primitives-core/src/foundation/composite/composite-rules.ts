import {
	findNonDisabledIndex,
	getMaxIndex,
	getMinIndex,
	isIndexOutOfBounds,
} from "../collection/collection-rules.js";
// The pure rules of a roving tab stop: the moves it acts on, the modifiers that stop it, a text
// field keeping its caret's moves, and the step one move makes along its orientation.
import type { CollectionEntry, NavigableList } from "../collection/index.js";
import type { PlatformTypes } from "../kernel/index.js";
import { getMoveStep, type Move, type MoveInput, type MoveModifier } from "../move/index.js";
import type {
	CaretPosition,
	CompositeItemFacts,
	RovingMoveFacts,
	RovingStepOptions,
} from "./composite-types.js";

const MODIFIERS: readonly MoveModifier[] = ["shiftKey", "ctrlKey", "altKey", "metaKey"];

/**
 * The indices the navigation of a widget such as a toolbar skips: items disabled and not focusable when
 * disabled. Other disabled items stay reachable.
 */
export function getSkippedIndices<T extends PlatformTypes>(
	entries: readonly CollectionEntry<T, CompositeItemFacts>[],
): number[] {
	const skipped: number[] = [];
	for (const entry of entries) {
		const metadata = entry.registration.metadata;
		if (metadata?.disabled && !metadata.focusableWhenDisabled) {
			skipped.push(entry.index);
		}
	}
	return skipped;
}

/** Whether a roving tab stop acts on `move`: the arrows, and the first and last items (no page). */
export function isRovingMove(move: Move): boolean {
	return move !== "pageUp" && move !== "pageDown";
}

/** Whether a modifier the roving tab stop doesn't allow is held. */
function isModifierHeld(input: MoveInput, allowed: readonly MoveModifier[]): boolean {
	return MODIFIERS.some((modifier) => input[modifier] && allowed.indexOf(modifier) === -1);
}

/**
 * Whether a text field keeps a move for its caret: while Shift selects or text is selected, while
 * the caret is inside the text, and until the caret reaches the end it moves toward. Along a row,
 * the caret's ends follow the field's own text direction when it has one.
 */
function textInputKeepsMove(
	input: MoveInput,
	field: CaretPosition,
	forward: Move,
	backward: Move,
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
	let caretForward = forward;
	let caretBackward = backward;
	if (horizontal && length > 0 && (input.move === "left" || input.move === "right")) {
		if (field.rtl != null) {
			caretForward = field.rtl ? "left" : "right";
			caretBackward = field.rtl ? "right" : "left";
		}
	}
	if (input.move !== caretBackward && selectionStart < length) {
		return true;
	}
	return input.move !== caretForward && selectionStart > 0;
}

/**
 * The index a move takes a roving tab stop's highlight to from `highlightedIndex`: the arrows along
 * its orientation (Left and Right swap in right-to-left text), the first and last items where
 * allowed, wrapping around the ends with `loopFocus` and skipping the items navigation skips. `null`
 * when the move goes nowhere; the platform prevents the default of a move that goes.
 */
export function getRovingStep(
	input: MoveInput,
	highlightedIndex: number,
	list: NavigableList,
	options: RovingStepOptions,
	source: RovingMoveFacts,
): number | null {
	const { move } = input;
	const axes = options.orientation ?? "both";
	const toEnd = move === "first" || move === "last";
	if ((toEnd && !(options.homeAndEnd ?? false)) || isModifierHeld(input, options.modifierKeys)) {
		return null;
	}
	const vertical = axes === "vertical";
	if (
		source.textInput != null &&
		textInputKeepsMove(
			input,
			source.textInput,
			vertical ? "down" : options.rtl ? "left" : "right",
			vertical ? "up" : options.rtl ? "right" : "left",
			!vertical,
		)
	) {
		return null;
	}
	const step = getMoveStep(move, axes, options.rtl);
	if (step === null) {
		return null;
	}
	const { disabledIndices } = options;
	const minIndex = getMinIndex(list, disabledIndices);
	const maxIndex = getMaxIndex(list, disabledIndices);
	const loopFocus = options.loopFocus ?? true;
	let nextIndex: number;
	if (step === "first") {
		nextIndex = minIndex;
	} else if (step === "last") {
		nextIndex = maxIndex;
	} else if (loopFocus && step === "forward" && highlightedIndex === maxIndex) {
		nextIndex = minIndex;
	} else if (loopFocus && step === "backward" && highlightedIndex === minIndex) {
		nextIndex = maxIndex;
	} else {
		nextIndex = findNonDisabledIndex(list, highlightedIndex, step === "backward", disabledIndices);
	}
	return nextIndex === highlightedIndex || isIndexOutOfBounds(list.size, nextIndex)
		? null
		: nextIndex;
}
