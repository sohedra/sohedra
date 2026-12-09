// Stepping a value by whole steps from the value it had: exact decimal steps from balances an app
// computed, grids based at `min`, coarse and fine steps, cancellation noise, and the floating-point
// fallback where the scaled integers aren't safe.
import { describe, expect, it } from "vitest";

import {
	type NumberFormatOptionsWithRounding,
	toValidatedNumber as toValidatedNumberImpl,
} from "../../../src/foundation/number/index.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

const min = Number.MIN_SAFE_INTEGER;
const max = Number.MAX_SAFE_INTEGER;

type StepOptions = {
	step: number | undefined;
	minWithDefault: number;
	maxWithDefault: number;
	minWithZeroDefault: number;
	format: NumberFormatOptionsWithRounding | undefined;
	snapOnStep: boolean;
	small: boolean;
	clamp: boolean;
	/** The value before the step, which the step moves from. */
	previousValue?: number;
	/** How many steps of `step` moved it (default 1). */
	steps?: number;
};

const defaultOptions: StepOptions = {
	step: 1,
	minWithDefault: min,
	maxWithDefault: max,
	minWithZeroDefault: 0,
	format: undefined,
	snapOnStep: true,
	small: false,
	clamp: true,
};

// The step's origin goes to the rule as `previousValue` and `steps` beside the stepped value.
const toValidatedNumber = (
	value: number | null,
	{ clamp, previousValue, steps, ...options }: StepOptions,
) =>
	toValidatedNumberImpl(intlLocale, value, {
		...options,
		shouldClamp: clamp,
		...(previousValue === undefined ? {} : { previousValue, steps: steps ?? 1 }),
	});

describe("toValidatedNumber", () => {
	describe("a step from the previous value", () => {
		it.each([
			{ name: "with snapping", snapOnStep: true },
			{ name: "without snapping", snapOnStep: false },
		])("advances through representable values beyond the safe integer scale $name", (row) => {
			let previousValue = 0.95;
			const step = 1e-16;
			const values = Array.from({ length: 2 }, () => {
				previousValue = toValidatedNumber(previousValue + step, {
					...defaultOptions,
					previousValue,
					step,
					snapOnStep: row.snapOnStep,
				})!;
				return previousValue;
			});

			expect(values).toEqual([0.9500000000000001, 0.9500000000000002]);
		});

		const multiply = (tick: number, cents: number) => tick * (cents / 100);

		it.each([
			{ name: "multiplying a price", balance: multiply, snapOnStep: true },
			{ name: "multiplying a price without snapping", balance: multiply, snapOnStep: false },
			{
				name: "adding line items",
				balance: (tick: number, cents: number) => {
					let sum = 0;
					for (let i = 0; i < Math.abs(tick); i += 1) {
						sum += Math.sign(tick) * (cents / 100);
					}
					return sum;
				},
				snapOnStep: true,
			},
			{
				name: "subtracting prices",
				balance: (tick: number, cents: number) => (1995 + tick * cents) / 100 - 19.95,
				snapOnStep: true,
			},
		])("steps from balances calculated by $name", ({ balance, snapOnStep }) => {
			const failures: string[] = [];

			for (const cents of [1, 3, 10, 15, 25]) {
				const step = cents / 100;
				for (let tick = -60; tick <= 60; tick += 1) {
					// The app does arithmetic in dollars; the expected result is computed in cents.
					const previousValue = balance(tick, cents);
					for (const count of [-3, -1, 1, 3]) {
						const expected = ((tick + count) * cents) / 100;
						const actual = toValidatedNumber(previousValue + count * step, {
							...defaultOptions,
							previousValue,
							step: Math.sign(count) * step,
							steps: Math.abs(count),
							snapOnStep,
						});
						if (actual !== expected) {
							failures.push(
								`${previousValue} + ${count} × ${step}: ${actual} (expected ${expected})`,
							);
						}
					}
				}
			}

			expect(failures).toEqual([]);
		});

		it("steps from calculated balances on an offset price grid", () => {
			const failures: string[] = [];

			for (const minCents of [-1999, 5]) {
				const minValue = minCents / 100;
				for (let tick = 0; tick <= 60; tick += 1) {
					const valueCents = minCents + tick * 25;
					const previousValue = (valueCents + 1995) / 100 - 19.95;
					for (const direction of [-1, 1]) {
						const step = direction * 0.25;
						const expected = Math.max(minCents, valueCents + direction * 25) / 100;
						const actual = toValidatedNumber(previousValue + step, {
							...defaultOptions,
							previousValue,
							step,
							minWithDefault: minValue,
							minWithZeroDefault: minValue,
						});
						if (actual !== expected) {
							failures.push(
								`${previousValue} + ${step} from ${minValue}: ${actual} (expected ${expected})`,
							);
						}
					}
				}
			}

			expect(failures).toEqual([]);
		});

		it.each([
			{ name: "below a tick", previousValue: -1, direction: 1, small: false, expected: 0 },
			{ name: "above a tick", previousValue: 1, direction: -1, small: false, expected: 0 },
			{
				name: "below a midpoint",
				previousValue: 5e11 - 1,
				direction: 1,
				small: true,
				expected: 1e12,
			},
			{
				name: "above a midpoint",
				previousValue: -5e11 + 1,
				direction: -1,
				small: true,
				expected: -1e12,
			},
		])("keeps a one-unit difference $name on a coarse grid", (row) => {
			const step = row.direction * 1e12;

			expect(
				toValidatedNumber(row.previousValue + step, {
					...defaultOptions,
					previousValue: row.previousValue,
					step,
					small: row.small,
				}),
			).toBe(row.expected);
		});

		it("keeps a large fractional operand when a coarse step nearly cancels it", () => {
			const previousValue = 100_000_000_000_000.02;
			const step = -100_000_000_000_000;

			expect(
				toValidatedNumber(previousValue + step, {
					...defaultOptions,
					previousValue,
					step,
					snapOnStep: false,
				}),
			).toBe(0.015625);
		});

		it("leaves a fraction of a step to floating point", () => {
			expect(
				toValidatedNumber(1 + 0.25, {
					...defaultOptions,
					snapOnStep: false,
					previousValue: 1,
					steps: 0.25,
				}),
			).toBe(1.25);
		});

		it.each([
			{ name: "incrementing", step: 0.1, expected: 0.4 },
			{ name: "decrementing", step: -0.1, expected: 0.1 },
		])("rounds a small step halfway between ticks in its direction when $name", (row) => {
			expect(
				toValidatedNumber(0.25 + row.step, {
					...defaultOptions,
					step: row.step,
					small: true,
					previousValue: 0.25,
				}),
			).toBe(row.expected);
		});

		it.each([
			{
				name: "a microsecond step up",
				value: 1_700_000_000,
				step: 0.000001,
				min,
				expected: 1700000000.000001,
			},
			{
				name: "a microsecond step down",
				value: 1_700_000_000,
				step: -0.000001,
				min,
				expected: 1699999999.999999,
			},
			{
				name: "an explicit safe-integer minimum",
				value: 2,
				step: 1,
				min: Number.MIN_SAFE_INTEGER + 1,
				expected: 3,
			},
			{
				name: "a distant offset integer grid",
				value: 1,
				step: 3,
				min: Number.MIN_SAFE_INTEGER + 2,
				expected: 4,
			},
			{ name: "a step up from a distant `min`", value: 0, step: 1, min: -(2 ** 50), expected: 1 },
			{
				name: "a large integer",
				value: 1_700_000_000_000_000,
				step: 1,
				min,
				expected: 1_700_000_000_000_001,
			},
		])("moves exactly one tick for $name", ({ value, step, min: minWithDefault, expected }) => {
			expect(
				toValidatedNumber(value + step, {
					...defaultOptions,
					step,
					minWithDefault,
					minWithZeroDefault: minWithDefault === min ? 0 : minWithDefault,
					previousValue: value,
				}),
			).toBe(expected);
		});

		it("advances when dividing by the step lands just short of a tick", () => {
			// 16384.01 / 0.01 === 1638400.9999999998 in binary floating point.
			expect(
				toValidatedNumber(16384 + 0.01, {
					...defaultOptions,
					step: 0.01,
					minWithDefault: 0,
					previousValue: 16384,
				}),
			).toBe(16384.01);
		});

		it("advances to the next tick when the snap base is far from the value", () => {
			// (0.02 + 40000) / 0.01 === 4000001.9999999995 in binary floating point.
			expect(
				toValidatedNumber(0.01 + 0.01, {
					...defaultOptions,
					step: 0.01,
					minWithDefault: -40000,
					minWithZeroDefault: -40000,
					previousValue: 0.01,
				}),
			).toBe(0.02);
		});

		it("snaps to a grid whose base has more decimal places than the step", () => {
			// -0.95 + 9 * 0.1 === -0.04999999999999993 in binary floating point.
			expect(
				toValidatedNumber(-0.1 + 0.1, {
					...defaultOptions,
					step: 0.1,
					minWithDefault: -0.95,
					minWithZeroDefault: -0.95,
					previousValue: -0.1,
				}),
			).toBe(-0.05);
		});
	});

	describe("cancellation noise", () => {
		it("cleans it when stepping to a much smaller value", () => {
			// 10.1 - 10 === 0.09999999999999964 in binary floating point.
			expect(
				toValidatedNumber(10.1 - 10, {
					...defaultOptions,
					step: -10,
					snapOnStep: false,
					previousValue: 10.1,
				}),
			).toBe(0.1);
		});

		it("cleans it when the value moved by several steps", () => {
			// 0.3 - 3 * 0.1 === -5.551115123125783e-17 in binary floating point.
			expect(
				toValidatedNumber(0.3 - 3 * 0.1, {
					...defaultOptions,
					step: -0.1,
					snapOnStep: false,
					previousValue: 0.3,
					steps: 3,
				}),
			).toBe(0);
		});

		it("ignores the decimal places of `min` when not snapping", () => {
			expect(
				toValidatedNumber(10.1 - 10, {
					...defaultOptions,
					step: -10,
					snapOnStep: false,
					minWithDefault: -1 / 3,
					previousValue: 10.1,
				}),
			).toBe(0.1);
		});

		it("cleans it before explicit rounding", () => {
			// 10.1 - 10 === 0.09999999999999964 in binary floating point, which floors to 0.09.
			expect(
				toValidatedNumber(10.1 - 10, {
					...defaultOptions,
					step: -10,
					snapOnStep: false,
					format: { maximumFractionDigits: 2, roundingMode: "floor" },
					previousValue: 10.1,
				}),
			).toBe(0.1);
		});

		it("cleans noise larger than the cleanup cap when snapping", () => {
			// -10000000 + 1000000001 * 0.01 === 0.009999999776482582 in binary floating point.
			expect(
				toValidatedNumber(0 + 0.01, {
					...defaultOptions,
					step: 0.01,
					minWithDefault: -10_000_000,
					minWithZeroDefault: -10_000_000,
					previousValue: 0,
				}),
			).toBe(0.01);
		});

		it("cleans it when snapping to a step grid based at `min`", () => {
			// -5.3 + 53 * 0.1 === 8.881784197001252e-16 in binary floating point.
			expect(
				toValidatedNumber(-0.1 + 0.1, {
					...defaultOptions,
					step: 0.1,
					minWithDefault: -5.3,
					minWithZeroDefault: -5.3,
					previousValue: -0.1,
				}),
			).toBe(0);
		});
	});

	// The expected values are the floating-point results.
	it.each([
		{
			name: "the previous value",
			previousValue: 100000.00000000007,
			step: -10,
			steps: 10000,
			expected: 7.27595761418343e-11,
		},
		{
			name: "the result",
			previousValue: 6.1,
			step: 900000.000000003,
			steps: 10000,
			expected: 9000000006.10003,
		},
	])("falls back to floating point when the scaled integer for $name is unsafe", (row) => {
		expect(
			toValidatedNumber(row.previousValue + row.steps * row.step, {
				...defaultOptions,
				step: row.step,
				snapOnStep: false,
				previousValue: row.previousValue,
				steps: row.steps,
			}),
		).toBe(row.expected);
	});
});
