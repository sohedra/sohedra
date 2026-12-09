// Slider's pure decisions: a value clamped between its neighbours, the keys, a pointer's place on
// the track, which thumb a press drives, and what a dragged thumb does to the others.

import { describe, expect, it } from "vitest";

import {
	getKeyboardValue,
	getPushedThumbValues,
	getSliderValue,
	isCompositeKey,
	isSliderKey,
	type MeasuredTrack,
	pickPressedThumb,
	resolveThumbCollision,
	type SliderProposal,
	type SliderKeyInput,
	trackFraction,
} from "../../../src/components/slider/slider-rules.js";
import type { SliderThumbCollisionBehavior } from "../../../src/components/slider/slider-types.js";

const facts = (overrides: Partial<SliderKeyInput>): SliderKeyInput => ({
	key: "ArrowRight",
	shiftKey: false,
	index: 0,
	values: [50],
	min: 0,
	max: 100,
	step: 1,
	largeStep: 10,
	minStepsBetweenValues: 0,
	rtl: false,
	...overrides,
});

const track = (startPadding = 0, endPadding = 0): MeasuredTrack => ({
	rect: { x: 100, y: 50, width: 200, height: 100 },
	startPadding,
	endPadding,
});

const axis = { vertical: false, rtl: false, inset: 0, grabOffset: 0 };

const thumb = (midpoint: number, disabled = false) => ({
	midpoint,
	size: 20,
	disabled,
});

/** `resolveThumbCollision` with positional arguments, so each case fits a line. */
function resolve(
	behavior: SliderThumbCollisionBehavior,
	values: readonly number[],
	currentValues: readonly number[] | undefined,
	initialValues: readonly number[] | undefined,
	pressedIndex: number,
	nextValue: number,
	min: number,
	max: number,
	step: number,
	minStepsBetweenValues: number,
): SliderProposal {
	return resolveThumbCollision({
		behavior,
		values,
		currentValues,
		initialValues,
		pressedIndex,
		nextValue,
		min,
		max,
		step,
		minStepsBetweenValues,
	});
}

describe("getSliderValue", () => {
	it("clamps a single value to the min/max range", () => {
		expect(getSliderValue(150, 0, 0, 100, false, [50])).toBe(100);
		expect(getSliderValue(-10, 0, 0, 100, false, [50])).toBe(0);
	});

	describe("range neighbours", () => {
		it("does not let a thumb cross a neighbour whose value is 0", () => {
			expect(getSliderValue(5, 0, -10, 10, true, [-10, 0])).toEqual([0, 0]);
			expect(getSliderValue(-5, 1, -10, 10, true, [0, 10])).toEqual([0, 0]);
		});

		it("bounds a thumb between its real neighbours", () => {
			expect(getSliderValue(50, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 50, 80]);
			expect(getSliderValue(90, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 80, 80]);
			expect(getSliderValue(10, 1, 0, 100, true, [20, 40, 80])).toEqual([20, 20, 80]);
		});

		it("leaves the outer edges unbounded by missing neighbours", () => {
			expect(getSliderValue(-30, 0, -50, 50, true, [-20, 0])).toEqual([-30, 0]);
			expect(getSliderValue(40, 1, -50, 50, true, [-20, 0])).toEqual([-20, 40]);
		});
	});
});

describe("getKeyboardValue", () => {
	it("steps with the arrows, by largeStep with Shift", () => {
		expect(getKeyboardValue(facts({ key: "ArrowRight" }))).toBe(51);
		expect(getKeyboardValue(facts({ key: "ArrowUp" }))).toBe(51);
		expect(getKeyboardValue(facts({ key: "ArrowLeft" }))).toBe(49);
		expect(getKeyboardValue(facts({ key: "ArrowDown", shiftKey: true }))).toBe(40);
	});

	it("swaps Left and Right in rtl", () => {
		expect(getKeyboardValue(facts({ key: "ArrowRight", rtl: true }))).toBe(49);
		expect(getKeyboardValue(facts({ key: "ArrowLeft", rtl: true }))).toBe(51);
	});

	it("steps by largeStep with Page Up and Down, within the range", () => {
		expect(getKeyboardValue(facts({ key: "PageUp", values: [95] }))).toBe(100);
		expect(getKeyboardValue(facts({ key: "PageDown", values: [5] }))).toBe(0);
	});

	it("goes to the ends with Home and End, or as far as the neighbours allow", () => {
		expect(getKeyboardValue(facts({ key: "Home" }))).toBe(0);
		expect(getKeyboardValue(facts({ key: "End" }))).toBe(100);
		const range = { values: [20, 60], step: 2, minStepsBetweenValues: 3 };
		expect(getKeyboardValue(facts({ ...range, key: "End", index: 0 }))).toBe(54);
		expect(getKeyboardValue(facts({ ...range, key: "Home", index: 1 }))).toBe(26);
	});

	it("snaps an off-grid value to the step before stepping, at the step's precision", () => {
		expect(getKeyboardValue(facts({ values: [0.3], step: 0.1, key: "ArrowUp" }))).toBe(0.4);
		expect(getKeyboardValue(facts({ values: [12], step: 5, key: "ArrowUp" }))).toBe(15);
	});

	it("ignores other keys", () => {
		expect(getKeyboardValue(facts({ key: "a" }))).toBeNull();
		expect(isSliderKey("PageUp")).toBe(true);
		expect(isSliderKey("Enter")).toBe(false);
		expect(isCompositeKey("PageUp")).toBe(false);
		expect(isCompositeKey("Home")).toBe(true);
	});
});

describe("trackFraction", () => {
	it("reads a horizontal track from its left edge", () => {
		expect(trackFraction({ x: 150, y: 0 }, track(), axis)).toBe(0.25);
	});

	it("reads a right-to-left track from its right edge", () => {
		expect(trackFraction({ x: 150, y: 0 }, track(), { ...axis, rtl: true })).toBe(0.75);
	});

	it("reads a vertical track from its bottom edge, whatever the direction", () => {
		const vertical = { ...axis, vertical: true };
		expect(trackFraction({ x: 0, y: 125 }, track(), vertical)).toBe(0.25);
		expect(trackFraction({ x: 0, y: 125 }, track(), { ...vertical, rtl: true })).toBe(0.25);
	});

	it("leaves out the padding at both ends", () => {
		// 20px at the start and 30px at the end leave 150px, starting at 120.
		expect(trackFraction({ x: 195, y: 0 }, track(20, 30), axis)).toBe(0.5);
	});

	it("insets both ends by half a handle", () => {
		// A 40px handle: its center travels from 120 to 280.
		expect(trackFraction({ x: 120, y: 0 }, track(), { ...axis, inset: 20 })).toBe(0);
		expect(trackFraction({ x: 200, y: 0 }, track(), { ...axis, inset: 20 })).toBe(0.5);
	});

	it("follows the handle's center, not the point that grabbed it", () => {
		// Grabbed 10px right of its center: the pointer at 160 puts the center at 150.
		expect(trackFraction({ x: 160, y: 0 }, track(), { ...axis, grabOffset: 10 })).toBe(0.25);
	});

	it("clamps to the track", () => {
		expect(trackFraction({ x: 0, y: 0 }, track(), axis)).toBe(0);
		expect(trackFraction({ x: 1000, y: 0 }, track(), axis)).toBe(1);
	});

	it("is NaN on a track with no length", () => {
		const empty = {
			rect: { x: 100, y: 0, width: 0, height: 0 },
			startPadding: 0,
			endPadding: 0,
		};
		expect(trackFraction({ x: 100, y: 0 }, empty, axis)).toBeNaN();
	});
});

describe("pickPressedThumb", () => {
	it("drives the pressed thumb", () => {
		expect(pickPressedThumb(1, [20, 60], 100, [thumb(20), thumb(60)], 0)).toBe(1);
	});

	it("drives the lowest of the thumbs stacked at max", () => {
		expect(pickPressedThumb(2, [10, 100, 100], 100, [], 0)).toBe(1);
	});

	it("drives the enabled thumb closest to a track press, the last on a tie", () => {
		const thumbs = [thumb(20), thumb(60), thumb(80)];
		expect(pickPressedThumb(-1, [20, 60, 80], 100, thumbs, 35)).toBe(0);
		expect(pickPressedThumb(-1, [20, 60, 80], 100, thumbs, 70)).toBe(2);
		expect(pickPressedThumb(-1, [20, 60], 100, [thumb(20, true), thumb(60)], 25)).toBe(1);
		expect(pickPressedThumb(-1, [20], 100, [thumb(20, true)], 25)).toBe(-1);
	});
});

describe("getPushedThumbValues", () => {
	it("pushes the next thumb forward when moving past it", () => {
		const result = getPushedThumbValues([20, 40], 0, 70, 0, 100, 1, 0);

		expect(result).toEqual([70, 70]);
	});

	it("ensures minimum distance between thumbs while pushing forward", () => {
		const result = getPushedThumbValues([20, 40], 0, 60, 0, 100, 1, 5);

		expect(result).toEqual([60, 65]);
	});

	it("pushes previous thumbs backward when moving before them", () => {
		const result = getPushedThumbValues([20, 40], 1, -10, 0, 100, 1, 0);

		expect(result).toEqual([0, 0]);
	});

	it("pushes multiple thumbs in sequence", () => {
		const result = getPushedThumbValues([10, 50, 90], 1, 95, 0, 100, 1, 5);

		expect(result).toEqual([10, 95, 100]);
	});

	it("allows fractional minimum distances", () => {
		const result = getPushedThumbValues([0, 1], 0, 1.4, 0, 10, 1, 0.4);

		expect(result[0]).toBe(1.4);
		expect(result[1]).toBe(1.8);
	});

	it("restores pushed thumbs towards their initial value when space allows", () => {
		const initialValues = [30, 50];

		const pushed = getPushedThumbValues(initialValues, 1, 20, 0, 100, 1, 0, initialValues);

		expect(pushed).toEqual([20, 20]);

		const restored = getPushedThumbValues(pushed, 1, 35, 0, 100, 1, 0, initialValues);

		expect(restored).toEqual([30, 35]);
	});
});

describe("resolveThumbCollision", () => {
	it('prevents thumbs from passing each other when behavior is "none"', () => {
		const result = resolve("none", [20, 40], undefined, undefined, 0, 70, 0, 100, 1, 0);

		expect(result.value).toEqual([40, 40]);
		expect(result.thumbIndex).toBe(0);
		expect(result.didSwap).toBe(false);
	});

	it('pushes thumbs forward without cling when behavior is "push"', () => {
		const result = resolve("push", [20, 40], undefined, undefined, 0, 70, 0, 100, 1, 0);

		expect(result.value).toEqual([70, 70]);
		expect(result.thumbIndex).toBe(0);
		expect(result.didSwap).toBe(false);
	});

	it("keeps pushed thumbs in place when moving backward in push mode", () => {
		const startValues = [20, 40];

		const pushed = resolve("push", startValues, startValues, startValues, 0, 70, 0, 100, 1, 0);

		const nextValues = pushed.value as number[];
		expect(nextValues).toEqual([70, 70]);

		const movedBack = resolve("push", nextValues, nextValues, startValues, 0, 30, 0, 100, 1, 0);

		expect(movedBack.value).toEqual([30, 70]);
		expect(movedBack.thumbIndex).toBe(0);
		expect(movedBack.didSwap).toBe(false);
	});

	it('swaps thumbs when behavior is "swap"', () => {
		const result = resolve("swap", [20, 40], undefined, undefined, 0, 65, 0, 100, 1, 0);

		expect(result.value).toEqual([40, 65]);
		expect(result.thumbIndex).toBe(1);
		expect(result.didSwap).toBe(true);
	});

	it("maintains swap continuity with minimum steps when provided current and initial values", () => {
		const startValues = [20, 80];

		const first = resolve("swap", startValues, startValues, startValues, 0, 85, 0, 100, 1, 10);

		const firstValues = first.value as number[];
		expect(firstValues).toEqual([70, 85]);
		expect(first.thumbIndex).toBe(1);
		expect(first.didSwap).toBe(true);

		const continued = resolve(
			"swap",
			startValues,
			firstValues,
			startValues,
			first.thumbIndex,
			95,
			0,
			100,
			1,
			10,
		);

		const continuedValues = continued.value as number[];
		expect(continuedValues).toEqual([70, 95]);
		expect(continued.thumbIndex).toBe(1);
		expect(continued.didSwap).toBe(false);
	});

	it("does not swap before reaching neighbour value with minimum steps", () => {
		const result = resolve("swap", [25, 45], [40, 45], [25, 45], 0, 44, 0, 100, 1, 5);

		const resultValues = result.value as number[];
		expect(resultValues).toEqual([40, 45]);
		expect(result.thumbIndex).toBe(0);
		expect(result.didSwap).toBe(false);
	});

	it("swaps once reaching the neighbour value with minimum steps", () => {
		const result = resolve("swap", [25, 45], [40, 45], [25, 45], 0, 45, 0, 100, 1, 5);

		const resultValues = result.value as number[];
		expect(resultValues).toEqual([40, 45]);
		expect(result.thumbIndex).toBe(1);
		expect(result.didSwap).toBe(true);
	});

	it("does not swap backward before reaching neighbour value with minimum steps", () => {
		const result = resolve("swap", [25, 45], [25, 40], [25, 45], 1, 29, 0, 100, 1, 5);

		const resultValues = result.value as number[];
		expect(resultValues).toEqual([25, 30]);
		expect(result.thumbIndex).toBe(1);
		expect(result.didSwap).toBe(false);
	});

	it("swaps backward once reaching the neighbour value with minimum steps", () => {
		const result = resolve("swap", [25, 45], [25, 40], [25, 45], 1, 25, 0, 100, 1, 5);

		const resultValues = result.value as number[];
		expect(resultValues).toEqual([25, 30]);
		expect(result.thumbIndex).toBe(0);
		expect(result.didSwap).toBe(true);
	});

	it("does not move the clamped neighbour when swapping across with minimum steps", () => {
		const startValues = [25, 45];
		const currentValues = [40, 45];

		const result = resolve("swap", currentValues, currentValues, startValues, 0, 46, 0, 100, 1, 5);

		const resultValues = result.value as number[];
		expect(resultValues).toEqual([40, 46]);
		expect(result.thumbIndex).toBe(1);
		expect(result.didSwap).toBe(true);
	});

	it("uses current values when a controlled range grows during a swap interaction", () => {
		const result = resolve("swap", [20, 40], [20, 40, 60], [20, 40], 1, 70, 0, 100, 1, 0);

		expect(result).toEqual({
			value: [20, 60, 70],
			thumbIndex: 2,
			didSwap: true,
		});
	});

	it("keeps the thumbs past the swap when a controlled range grows by two during it", () => {
		const result = resolve("swap", [20, 40], [20, 40, 60, 80], [20, 40], 1, 70, 0, 100, 1, 0);

		expect(result).toEqual({
			value: [20, 60, 70, 80],
			thumbIndex: 2,
			didSwap: true,
		});
	});

	it("returns a scalar when the live values shrink to one item during an interaction", () => {
		const result = resolve("push", [20, 40], [20], [20, 40], 0, 30, 0, 100, 1, 0);

		expect(result).toEqual({
			value: 30,
			thumbIndex: 0,
			didSwap: false,
		});
	});
});
