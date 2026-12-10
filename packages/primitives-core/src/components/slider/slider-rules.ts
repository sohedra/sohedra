// Slider's decisions, as pure functions over plain values: its values, what a key does to a thumb,
// where a pointer is along the control, which thumb a press drives, and what a dragged thumb does to
// its neighbours. The pointer math runs on every pointer move.
import { ROVING_KEYS } from "../../foundation/composite/composite-rules.js";
import type { Point, Rect } from "../../foundation/kernel/index.js";
import { getDecimalPrecision } from "../../foundation/number/number-decimal.js";
import { clamp } from "../../foundation/number/number-range.js";
import { roundValueToStep } from "../../foundation/number/number-step.js";
import type { SliderThumbCollisionBehavior, SliderValue } from "./slider-types.js";

/** Ascending numeric order, for `sort`. */
function asc(a: number, b: number): number {
	return a - b;
}

/** Whether two values are the same: the same number, or arrays with the same items. */
export function areValuesEqual(a: SliderValue, b: SliderValue): boolean {
	if (a === b) {
		return true;
	}
	if (!Array.isArray(a) || !Array.isArray(b)) {
		return false;
	}
	const left = a as readonly number[];
	const right = b as readonly number[];
	return left.length === right.length && left.every((item, index) => item === right[index]);
}

/** The thumbs' values: each clamped to the range, in ascending order. */
export function toSliderValues(value: SliderValue, min: number, max: number): number[] {
	if (!Array.isArray(value)) {
		return [clamp(value as number, min, max)];
	}
	return (value as readonly number[]).map((item) => clamp(item, min, max)).sort(asc);
}

/**
 * The slider's value after the thumb at `index` was set to `valueInput` (a key or the thumb's
 * input): clamped to the range and, for a range slider, to the thumb's neighbours.
 */
export function getSliderValue(
	valueInput: number,
	index: number,
	min: number,
	max: number,
	range: boolean,
	values: readonly number[],
): number | number[] {
	const clamped = clamp(valueInput, min, max);
	if (!range) {
		return clamped;
	}
	const output = values.slice();
	// Bound the new value to the thumb's neighbours.
	output[index] = clamp(clamped, values[index - 1] ?? -Infinity, values[index + 1] ?? Infinity);
	return output.sort(asc);
}

/** Whether every pair of neighbouring values is at least `step * minStepsBetweenValues` apart. */
export function validateMinimumDistance(
	values: SliderValue,
	step: number,
	minStepsBetweenValues: number,
): boolean {
	if (!Array.isArray(values)) {
		return true;
	}
	const list = values as readonly number[];
	const minDistance = step * minStepsBetweenValues;
	for (let i = 0; i < list.length - 1; i += 1) {
		if (!(Math.abs(list[i]! - list[i + 1]!) >= minDistance)) {
			return false;
		}
	}
	return true;
}

/** The value at `fraction` of the range (`0` is `min`), snapped to the step grid from `min`. */
export function valueFromFraction(
	fraction: number,
	min: number,
	max: number,
	step: number,
): number {
	const value = roundValueToStep((max - min) * fraction + min, step, min);
	return clamp(value, min, max);
}

const SLIDER_KEYS = new Set([...ROVING_KEYS, "PageUp", "PageDown"]);

/** Whether a thumb handles `key`. */
export function isSliderKey(key: string): boolean {
	return SLIDER_KEYS.has(key);
}

/** Whether a thumb keeps `key` from reaching an outer composite (arrows, Home and End). */
export function isCompositeKey(key: string): boolean {
	return ROVING_KEYS.indexOf(key) !== -1;
}

/** A key pressed on a thumb, with what the thumb knows about its slider. */
export interface SliderKeyInput {
	readonly key: string;
	readonly shiftKey: boolean;
	/** The thumb's index and the slider's values. */
	readonly index: number;
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly largeStep: number;
	readonly minStepsBetweenValues: number;
	readonly rtl: boolean;
}

/** `thumbValue` moved `direction` steps of `increment`, at the precision of its inputs. */
function stepValue(
	thumbValue: number,
	increment: number,
	direction: number,
	min: number,
	max: number,
): number {
	const value = thumbValue + increment * direction;
	const precision = Math.max(
		getDecimalPrecision(thumbValue),
		getDecimalPrecision(increment),
		getDecimalPrecision(min),
	);
	return clamp(Number(value.toFixed(precision)), min, max);
}

/**
 * The value a key moves a thumb to, or `null` for a key that doesn't move it. Arrows step by
 * `step` (`largeStep` with Shift; Left and Right swap in rtl), Page Up and Down by `largeStep`,
 * Home and End go to the range's ends (in a range slider, as far as the neighbours allow).
 */
export function getKeyboardValue(input: SliderKeyInput): number | null {
	const { index, values, min, max, step, largeStep, rtl } = input;
	const range = values.length > 1;
	const thumbValue = values[index]!;
	let increment = input.shiftKey ? largeStep : step;
	let direction = 0;

	switch (input.key) {
		case "ArrowUp":
			direction = 1;
			break;
		case "ArrowRight":
			direction = rtl ? -1 : 1;
			break;
		case "ArrowDown":
			direction = -1;
			break;
		case "ArrowLeft":
			direction = rtl ? 1 : -1;
			break;
		case "PageUp":
			increment = largeStep;
			direction = 1;
			break;
		case "PageDown":
			increment = largeStep;
			direction = -1;
			break;
		case "End": {
			const next = values[index + 1];
			return range && next !== undefined && Number.isFinite(next)
				? next - step * input.minStepsBetweenValues
				: max;
		}
		case "Home": {
			const previous = values[index - 1];
			return range && previous !== undefined && Number.isFinite(previous)
				? previous + step * input.minStepsBetweenValues
				: min;
		}
		default:
			return null;
	}

	return stepValue(roundValueToStep(thumbValue, step, min), increment, direction, min, max);
}

/** The control as the platform measures it on a press or a move. */
export interface MeasuredTrack {
	/** The control's box in layout coordinates (web: `getBoundingClientRect()`). */
	readonly rect: Rect;
	/**
	 * The border and padding at the control's start (inline start, or top when vertical) and end
	 * (inline end, or bottom): the pointer can't reach a value there.
	 */
	readonly startPadding: number;
	readonly endPadding: number;
}

/** How a pointer position is read along the control. */
export interface TrackAxis {
	/** A vertical control runs from its bottom (0) to its top (1). */
	readonly vertical: boolean;
	/** A horizontal right-to-left control runs from its right edge. */
	readonly rtl: boolean;
	/**
	 * How far (px) the control's ends are inset, so a thumb that stays inside the control (half its
	 * size) has its center at 0 and 1.
	 */
	readonly inset: number;
	/**
	 * Where the pointer grabbed the thumb, relative to the thumb's center (px along the axis): the
	 * thumb's center follows the pointer, not the point that was grabbed.
	 */
	readonly grabOffset: number;
}

/**
 * The pointer's position along the control, from `0` at its start to `1` at its end, clamped to
 * that range. `NaN` when the control has no length to move along.
 */
export function trackFraction(point: Point, track: MeasuredTrack, axis: TrackAxis): number {
	const { rect, startPadding, endPadding } = track;
	const length =
		(axis.vertical ? rect.height : rect.width) - startPadding - endPadding - axis.inset * 2;
	const x = point.x - axis.grabOffset;
	const y = point.y - axis.grabOffset;
	let distance: number;
	if (axis.vertical) {
		distance = rect.y + rect.height - y - endPadding;
	} else {
		distance = (axis.rtl ? rect.x + rect.width - x : x - rect.x) - startPadding;
	}
	return Math.max(0, Math.min((distance - axis.inset) / length, 1));
}

/** A thumb as the platform measures it when the slider is pressed. */
export interface MeasuredThumb {
	/** The thumb's center along the slider's axis (x, or y when vertical). */
	readonly midpoint: number;
	/** The thumb's length along the slider's axis. */
	readonly size: number;
	/** Whether the thumb's input is disabled (a disabled thumb is never picked). */
	readonly disabled: boolean;
}

/**
 * The thumb a press drives. A press on a thumb (`pressedIndex`) drives that thumb, except that of
 * thumbs stacked at `max` the lowest one moves, so the stack can be pulled apart. A press on the
 * track drives the closest enabled thumb to `coordinate` (the last one on a tie). `-1` when no
 * thumb can move.
 */
export function pickPressedThumb(
	pressedIndex: number,
	values: readonly number[],
	max: number,
	thumbs: readonly (MeasuredThumb | null)[],
	coordinate: number,
): number {
	if (pressedIndex > -1 && pressedIndex < values.length) {
		if (values[pressedIndex] !== max) {
			return pressedIndex;
		}
		let candidate = pressedIndex;
		while (candidate > 0 && values[candidate - 1] === max) {
			candidate -= 1;
		}
		return candidate;
	}

	let closest = -1;
	let minDistance: number | undefined;
	thumbs.forEach((thumb, index) => {
		if (!thumb || thumb.disabled) {
			return;
		}
		const distance = Math.abs(coordinate - thumb.midpoint);
		if (minDistance === undefined || distance <= minDistance) {
			closest = index;
			minDistance = distance;
		}
	});
	return closest;
}

/** Where a pointer put the thumbs: the new value, the thumb that moved, and whether it swapped. */
export interface SliderProposal {
	readonly value: number | number[];
	readonly thumbIndex: number;
	readonly didSwap: boolean;
}

/**
 * The values after the thumb at `index` moved to `nextValue`, pushing its neighbours along while
 * keeping `minStepsBetweenValues` between them. A neighbour pushed earlier in the gesture moves
 * back towards `initialValues` (where it was when the gesture started) as room frees up.
 */
export function getPushedThumbValues(
	values: readonly number[],
	index: number,
	nextValue: number,
	min: number,
	max: number,
	step: number,
	minStepsBetweenValues: number,
	initialValues?: readonly number[],
): number[] {
	const nextValues = values.slice();
	const minValueDifference = step * minStepsBetweenValues;
	const lastIndex = nextValues.length - 1;
	const baseInitialValues = initialValues ?? values;

	const indexMin = min + index * minValueDifference;
	const indexMax = max - (lastIndex - index) * minValueDifference;
	nextValues[index] = clamp(nextValue, indexMin, indexMax);

	for (let i = index + 1; i <= lastIndex; i += 1) {
		const minAllowed = nextValues[i - 1]! + minValueDifference;
		const maxAllowed = max - (lastIndex - i) * minValueDifference;
		const initialValue = baseInitialValues[i]!;
		let candidate = Math.max(nextValues[i]!, minAllowed);
		if (initialValue < candidate) {
			candidate = Math.max(initialValue, minAllowed);
		}
		nextValues[i] = clamp(candidate, minAllowed, maxAllowed);
	}

	for (let i = index - 1; i >= 0; i -= 1) {
		const maxAllowed = nextValues[i + 1]! - minValueDifference;
		const minAllowed = min + i * minValueDifference;
		const initialValue = baseInitialValues[i]!;
		let candidate = Math.min(nextValues[i]!, maxAllowed);
		if (initialValue > candidate) {
			candidate = Math.min(initialValue, maxAllowed);
		}
		nextValues[i] = clamp(candidate, minAllowed, maxAllowed);
	}

	for (let i = 0; i <= lastIndex; i += 1) {
		nextValues[i] = Number(nextValues[i]!.toFixed(12));
	}
	return nextValues;
}

/** What a collision is resolved from. */
export interface ThumbCollisionInput {
	readonly behavior: SliderThumbCollisionBehavior;
	/** The slider's values. */
	readonly values: readonly number[];
	/** The values the gesture last applied, when they differ from `values`. */
	readonly currentValues: readonly number[] | null | undefined;
	/** The values when the gesture started. */
	readonly initialValues: readonly number[] | null | undefined;
	readonly pressedIndex: number;
	readonly nextValue: number;
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly minStepsBetweenValues: number;
}

/**
 * Where the pressed thumb of a range goes when the pointer asks for `nextValue`:
 * - `push`: it pushes its neighbours (they return towards where they started when it backs off);
 * - `swap`: past a neighbour, the neighbour takes its place and the pointer drives the neighbour;
 * - `none`: it stops at its neighbours.
 */
export function resolveThumbCollision(input: ThumbCollisionInput): SliderProposal {
	const { behavior, values, pressedIndex, nextValue, min, max, step, minStepsBetweenValues } =
		input;
	const activeValues = input.currentValues ?? values;
	const baselineValues = input.initialValues ?? values;

	if (activeValues.length <= 1) {
		return { value: nextValue, thumbIndex: 0, didSwap: false };
	}

	const minValueDifference = step * minStepsBetweenValues;

	// `push` does its own copy, bounds and rounding pass (and is the default: the hot path).
	if (behavior === "push") {
		return {
			value: getPushedThumbValues(
				activeValues,
				pressedIndex,
				nextValue,
				min,
				max,
				step,
				minStepsBetweenValues,
			),
			thumbIndex: pressedIndex,
			didSwap: false,
		};
	}

	// Shared by `swap` and `none`.
	const candidateValues = activeValues.slice();
	const previousNeighbor = candidateValues[pressedIndex - 1];
	const nextNeighbor = candidateValues[pressedIndex + 1];
	const lowerBound = previousNeighbor != null ? previousNeighbor + minValueDifference : min;
	const upperBound = nextNeighbor != null ? nextNeighbor - minValueDifference : max;
	const pressedValueAfterClamp = Number(clamp(nextValue, lowerBound, upperBound).toFixed(12));
	candidateValues[pressedIndex] = pressedValueAfterClamp;

	if (behavior !== "swap") {
		return { value: candidateValues, thumbIndex: pressedIndex, didSwap: false };
	}
	return swapThumbs(
		input,
		activeValues,
		baselineValues,
		candidateValues,
		pressedValueAfterClamp,
		minValueDifference,
	);
}

function swapThumbs(
	input: ThumbCollisionInput,
	activeValues: readonly number[],
	baselineValues: readonly number[],
	candidateValues: number[],
	pressedValueAfterClamp: number,
	minValueDifference: number,
): SliderProposal {
	const { pressedIndex, nextValue, min, max, step, minStepsBetweenValues } = input;
	const previousNeighbor = activeValues[pressedIndex - 1];
	const nextNeighbor = activeValues[pressedIndex + 1];
	const pressedInitialValue = activeValues[pressedIndex]!;
	const epsilon = 1e-7;

	const movingForward = nextValue > pressedInitialValue;
	const movingBackward = nextValue < pressedInitialValue;
	const shouldSwapForward =
		movingForward && nextNeighbor != null && nextValue >= nextNeighbor - epsilon;
	const shouldSwapBackward =
		movingBackward && previousNeighbor != null && nextValue <= previousNeighbor + epsilon;

	if (!shouldSwapForward && !shouldSwapBackward) {
		return { value: candidateValues, thumbIndex: pressedIndex, didSwap: false };
	}

	const targetIndex = shouldSwapForward ? pressedIndex + 1 : pressedIndex - 1;
	const initialValuesForPush = candidateValues.map((_, index) => {
		if (index === pressedIndex) {
			return pressedValueAfterClamp;
		}
		return baselineValues[index] ?? activeValues[index]!;
	});

	const nextValueForTarget = shouldSwapForward
		? Math.max(nextValue, candidateValues[targetIndex]!)
		: Math.min(nextValue, candidateValues[targetIndex]!);

	const adjustedValues = getPushedThumbValues(
		candidateValues,
		targetIndex,
		nextValueForTarget,
		min,
		max,
		step,
		minStepsBetweenValues,
		initialValuesForPush,
	);

	const neighborIndex = shouldSwapForward ? targetIndex - 1 : targetIndex + 1;
	const previousValue = adjustedValues[neighborIndex - 1];
	const nextValueAfter = adjustedValues[neighborIndex + 1];

	let neighborLowerBound = previousValue != null ? previousValue + minValueDifference : min;
	neighborLowerBound = Math.max(neighborLowerBound, min + neighborIndex * minValueDifference);
	let neighborUpperBound = nextValueAfter != null ? nextValueAfter - minValueDifference : max;
	neighborUpperBound = Math.min(
		neighborUpperBound,
		max - (adjustedValues.length - 1 - neighborIndex) * minValueDifference,
	);

	const restoredValue = clamp(pressedValueAfterClamp, neighborLowerBound, neighborUpperBound);
	adjustedValues[neighborIndex] = Number(restoredValue.toFixed(12));

	return { value: adjustedValues, thumbIndex: targetIndex, didSwap: true };
}
