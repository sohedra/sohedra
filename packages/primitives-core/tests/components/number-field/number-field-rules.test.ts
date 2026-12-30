// NumberField's rules: which characters and keys the input accepts and what a key does, which way
// a wheel turn steps, and a scrub area's per-move math.
import { describe, expect, it } from "vitest";

import {
	allowedNonNumericKeys,
	isValidCharacterString,
	numberMismatch,
	resolveKey,
	scrubMove,
	wheelDirection,
	wrapCursorCoordinate,
} from "../../../src/components/number-field/number-field-rules.js";
import type {
	KeyAction,
	KeyBounds,
	KeyTarget,
	TypingContext,
} from "../../../src/components/number-field/number-field-types.js";
import type { KeyFacts } from "../../../src/foundation/kernel/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

function context(overrides: Partial<TypingContext> = {}): TypingContext {
	return {
		locale: intlLocale,
		locales: "en-US",
		format: undefined,
		minWithDefault: Number.MIN_SAFE_INTEGER,
		allowOutOfRange: false,
		...overrides,
	};
}

function key(name: string, modifiers: Partial<Omit<KeyFacts, "key">> = {}): KeyFacts {
	return {
		key: name,
		shiftKey: false,
		ctrlKey: false,
		altKey: false,
		metaKey: false,
		composing: false,
		...modifiers,
	};
}

/** The input's text with the caret at the end, or the selection `[start, end)`. */
function target(text: string, start = text.length, end = start): KeyTarget {
	return { text, selectionStart: start, selectionEnd: end };
}

const noBounds: KeyBounds = { min: undefined, max: undefined };
const NATIVE: KeyAction = { type: "native" };
const BLOCK: KeyAction = { type: "block" };

function resolve(
	pressed: KeyFacts | string,
	on: KeyTarget = target(""),
	typing: Partial<TypingContext> = {},
	bounds: KeyBounds = noBounds,
): KeyAction {
	return resolveKey(
		typeof pressed === "string" ? key(pressed) : pressed,
		on,
		context(typing),
		bounds,
	);
}

describe("allowedNonNumericKeys", () => {
	it("allows the base separators and plus signs in every locale", () => {
		const keys = allowedNonNumericKeys(context({ minWithDefault: 0 }));
		for (const char of [".", ",", "．", "，", "٫", "٬", "+", "＋", "﹢"]) {
			expect(keys.has(char)).toBe(true);
		}
	});

	it("allows minus signs only when the minimum is negative or out-of-range entry is allowed", () => {
		const minusSigns = ["-", "−", "－", "‒", "–", "—", "﹣"];
		const negative = allowedNonNumericKeys(context({ minWithDefault: -1 }));
		const nonNegative = allowedNonNumericKeys(context({ minWithDefault: 0 }));
		const outOfRange = allowedNonNumericKeys(context({ minWithDefault: 0, allowOutOfRange: true }));
		for (const sign of minusSigns) {
			expect(negative.has(sign)).toBe(true);
			expect(nonNegative.has(sign)).toBe(false);
			expect(outOfRange.has(sign)).toBe(true);
		}
	});

	it("allows every character of the symbols the format renders", () => {
		const currency = allowedNonNumericKeys(
			context({ format: { style: "currency", currency: "USD" } }),
		);
		expect(currency.has("$")).toBe(true);

		const unit = allowedNonNumericKeys(
			context({ format: { style: "unit", unit: "kilometer-per-hour" } }),
		);
		for (const char of ["k", "m", "/", "h", " "]) {
			expect(unit.has(char)).toBe(true);
		}

		const scientific = allowedNonNumericKeys(context({ format: { notation: "scientific" } }));
		expect(scientific.has("E")).toBe(true);

		const plain = allowedNonNumericKeys(context());
		for (const char of ["$", "k", "E", "%", "a"]) {
			expect(plain.has(char)).toBe(false);
		}
	});

	it("allows a plain space when the format renders a space-like separator", () => {
		const keys = allowedNonNumericKeys(
			context({ locales: "fr-FR", format: { style: "currency", currency: "EUR" } }),
		);
		expect(keys.has("€")).toBe(true);
		expect(keys.has(" ")).toBe(true);
	});

	it("leaves out compact suffixes", () => {
		const keys = allowedNonNumericKeys(context({ format: { notation: "compact" } }));
		expect(keys.has("K")).toBe(false);
	});

	it("allows every percent and permille variant for percent formats", () => {
		const percent = allowedNonNumericKeys(context({ format: { style: "percent" } }));
		for (const char of ["%", "٪", "％", "﹪", "‰", "؉"]) {
			expect(percent.has(char)).toBe(true);
		}

		const unitPercent = allowedNonNumericKeys(
			context({ format: { style: "unit", unit: "percent" } }),
		);
		for (const char of ["%", "٪", "％", "﹪"]) {
			expect(unitPercent.has(char)).toBe(true);
		}
		expect(unitPercent.has("؉")).toBe(false);
		// The original also adds the permille variants for `unit: "permille"`, but Intl has no such
		// unit.
	});

	it("allows the locale's decimal separator for integer formats", () => {
		// A locale whose integer format renders no decimal part: the plain formatter's is taken.
		const parts = (withDecimal: boolean) => [
			{ type: "integer", value: "1" },
			...(withDecimal ? [{ type: "decimal", value: "⎖" }] : []),
		];
		const { locale } = createFakePlatform({
			locale: {
				numberFormat: (_locales, options) => ({
					format: () => "",
					formatToParts: () => parts(options?.maximumFractionDigits === undefined),
				}),
			},
		});
		const keys = allowedNonNumericKeys(context({ locale, format: { maximumFractionDigits: 0 } }));
		expect(keys.has("⎖")).toBe(true);
	});
});

describe("isValidCharacterString", () => {
	const allowed = () => allowedNonNumericKeys(context({ minWithDefault: 0 }));

	it("accepts digits of every numeral system", () => {
		for (const text of ["0123456789", "٠١٢٣", "۰۱۲۳", "０１２３", "零〇一二三"]) {
			expect(isValidCharacterString(text, allowed())).toBe(true);
		}
	});

	it("accepts separators, signs and format controls", () => {
		expect(isValidCharacterString("+1,234.5", allowed())).toBe(true);
		expect(isValidCharacterString("‎12‏", allowed())).toBe(true);
	});

	it("accepts a minus sign even when the key set leaves it out", () => {
		// Pasted or typed negatives parse, then clamp: only the keyboard filters the sign.
		expect(isValidCharacterString("-5", allowed())).toBe(true);
		expect(isValidCharacterString("−5", allowed())).toBe(true);
	});

	it("rejects characters the format doesn't render", () => {
		expect(isValidCharacterString("12a", allowed())).toBe(false);
		expect(isValidCharacterString("12%", allowed())).toBe(false);
		expect(isValidCharacterString("$12", allowed())).toBe(false);
	});

	it("accepts percent variants for a percent format", () => {
		const keys = allowedNonNumericKeys(context({ format: { style: "percent" } }));
		expect(isValidCharacterString("12%", keys)).toBe(true);
		expect(isValidCharacterString("12٪", keys)).toBe(true);
		expect(isValidCharacterString("12‰", keys)).toBe(true);
	});
});

describe("resolveKey", () => {
	it("lets digits through", () => {
		for (const digit of ["0", "5", "٣", "۳", "５", "五"]) {
			expect(resolve(digit, target("12"))).toEqual(NATIVE);
		}
	});

	it("blocks invalid single characters", () => {
		for (const char of ["a", "Z", "%", "$", "*", " "]) {
			expect(resolve(char, target("12"))).toEqual(BLOCK);
		}
	});

	describe("signs", () => {
		it("allows one sign", () => {
			expect(resolve("-", target(""))).toEqual(NATIVE);
			expect(resolve("+", target("5", 0))).toEqual(NATIVE);
			expect(resolve("−", target("5", 0))).toEqual(NATIVE);
		});

		it("blocks a second sign of either kind", () => {
			expect(resolve("-", target("-5"))).toEqual(BLOCK);
			expect(resolve("+", target("-5"))).toEqual(BLOCK);
			expect(resolve("-", target("+5"))).toEqual(BLOCK);
			expect(resolve("−", target("-5"))).toEqual(BLOCK);
		});

		it("allows a sign that replaces the whole text or the existing sign", () => {
			expect(resolve("+", target("-5", 0, 2))).toEqual(NATIVE);
			expect(resolve("−", target("-5", 0, 1))).toEqual(NATIVE);
			expect(resolve("-", target("5-", 1, 2))).toEqual(NATIVE);
			expect(resolve("+", target("+5", 0, 1))).toEqual(NATIVE);
			// A sign of the other kind replaces a selected sign too.
			expect(resolve("+", target("-5", 0, 1))).toEqual(NATIVE);
			// A selection that doesn't cover the sign.
			expect(resolve("+", target("-5", 1, 2))).toEqual(BLOCK);
		});

		it("blocks minus unless the minimum is negative or out-of-range entry is allowed", () => {
			expect(resolve("-", target(""), { minWithDefault: 0 })).toEqual(BLOCK);
			expect(resolve("-", target(""), { minWithDefault: -1 })).toEqual(NATIVE);
			expect(resolve("-", target(""), { minWithDefault: 0, allowOutOfRange: true })).toEqual(
				NATIVE,
			);
			// Plus is always allowed.
			expect(resolve("+", target(""), { minWithDefault: 0 })).toEqual(NATIVE);
		});
	});

	describe("symbols", () => {
		it("allows one decimal separator unless it is being replaced", () => {
			expect(resolve(".", target("15", 1))).toEqual(NATIVE);
			expect(resolve(".", target("1.5"))).toEqual(BLOCK);
			expect(resolve(".", target("1.5", 0, 3))).toEqual(NATIVE);
			expect(resolve(".", target("1.5", 1, 2))).toEqual(NATIVE);
			expect(resolve(".", target("1.5", 0, 1))).toEqual(BLOCK);
		});

		it("uses the locale's decimal separator", () => {
			expect(resolve(",", target("1,5"), { locales: "de-DE" })).toEqual(BLOCK);
			expect(resolve(",", target("15"), { locales: "de-DE" })).toEqual(NATIVE);
		});

		it("allows one currency symbol", () => {
			const format = { style: "currency", currency: "USD" } as const;
			expect(resolve("$", target("5", 0), { format })).toEqual(NATIVE);
			expect(resolve("$", target("$5"), { format })).toEqual(BLOCK);
			expect(resolve("$", target("$5", 0, 2), { format })).toEqual(NATIVE);
		});

		it("allows one percent sign", () => {
			const format = { style: "percent" } as const;
			expect(resolve("%", target("5"), { format })).toEqual(NATIVE);
			expect(resolve("%", target("5%"))).toEqual(BLOCK);
			expect(resolve("%", target("5%"), { format })).toEqual(BLOCK);
			expect(resolve("%", target("5%", 1, 2), { format })).toEqual(NATIVE);
		});

		it("allows percent and permille variants for percent formats", () => {
			expect(resolve("٪", target("5"), { format: { style: "percent" } })).toEqual(NATIVE);
			expect(resolve("‰", target("5"), { format: { style: "percent" } })).toEqual(NATIVE);
			expect(resolve("؉", target("5"), { format: { style: "percent" } })).toEqual(NATIVE);
			expect(resolve("﹪", target("5"), { format: { style: "unit", unit: "percent" } })).toEqual(
				NATIVE,
			);
			expect(resolve("٪", target("5"))).toEqual(BLOCK);
		});
	});

	it("leaves navigation keys native", () => {
		for (const name of [
			"Backspace",
			"Delete",
			"ArrowLeft",
			"ArrowRight",
			"Tab",
			"Enter",
			"Escape",
		]) {
			expect(resolve(name, target("12"))).toEqual(NATIVE);
		}
	});

	it("leaves keys of an IME composition native", () => {
		expect(resolve(key("a", { composing: true }), target("12"))).toEqual(NATIVE);
		expect(resolve(key("ArrowUp", { composing: true }), target("12"))).toEqual(NATIVE);
	});

	it("leaves modifier shortcuts native", () => {
		expect(resolve(key("a", { ctrlKey: true }), target("12"))).toEqual(NATIVE);
		expect(resolve(key("v", { metaKey: true }), target("12"))).toEqual(NATIVE);
		expect(resolve(key("a", { altKey: true }), target("12"))).toEqual(NATIVE);
		expect(resolve(key("ArrowUp", { ctrlKey: true }), target("12"))).toEqual(NATIVE);
		expect(resolve(key("ArrowDown", { metaKey: true }), target("12"))).toEqual(NATIVE);
	});

	it("steps on ArrowUp and ArrowDown, also with alt or shift", () => {
		expect(resolve("ArrowUp", target("12"))).toEqual({ type: "step", direction: 1 });
		expect(resolve("ArrowDown", target("12"))).toEqual({ type: "step", direction: -1 });
		expect(resolve(key("ArrowUp", { altKey: true }), target("12"))).toEqual({
			type: "step",
			direction: 1,
		});
		expect(resolve(key("ArrowDown", { altKey: true }), target("12"))).toEqual({
			type: "step",
			direction: -1,
		});
		expect(resolve(key("ArrowUp", { shiftKey: true }), target("12"))).toEqual({
			type: "step",
			direction: 1,
		});
	});

	it("jumps to min on Home and max on End only when the bound is set", () => {
		const bounds = { min: -5, max: 10 };
		expect(resolve("Home", target("12"), {}, bounds)).toEqual({ type: "boundary", value: -5 });
		expect(resolve("End", target("12"), {}, bounds)).toEqual({ type: "boundary", value: 10 });
		expect(resolve("Home", target("12"), {}, { min: 0, max: undefined })).toEqual({
			type: "boundary",
			value: 0,
		});
		expect(resolve("Home", target("12"))).toEqual(NATIVE);
		expect(resolve("End", target("12"))).toEqual(NATIVE);
		expect(resolve("End", target("12"), {}, { min: 0, max: undefined })).toEqual(NATIVE);
	});

	it("leaves other named keys native", () => {
		for (const name of ["PageUp", "PageDown", "Insert", "F5", "Shift", "Unidentified"]) {
			expect(resolve(name, target("12"))).toEqual(NATIVE);
		}
	});
});

describe("wheelDirection", () => {
	it("increments on a vertical turn up and decrements on a turn down", () => {
		expect(wheelDirection(0, -100, false)).toBe(1);
		expect(wheelDirection(0, 100, false)).toBe(-1);
	});

	it("does nothing without a delta", () => {
		expect(wheelDirection(0, 0, false)).toBe(null);
		expect(wheelDirection(0, 0, true)).toBe(null);
	});

	it("ignores horizontal turns so the page can scroll", () => {
		expect(wheelDirection(100, 0, false)).toBe(null);
		expect(wheelDirection(-100, 0, false)).toBe(null);
		expect(wheelDirection(100, 0.5, false)).toBe(null);
	});

	it("reads a shifted turn on the horizontal axis as the vertical one", () => {
		expect(wheelDirection(-100, 0, true)).toBe(1);
		expect(wheelDirection(100, 0, true)).toBe(-1);
		// Where the browser doesn't swap the axis, shift keeps the vertical delta.
		expect(wheelDirection(0, -100, true)).toBe(1);
		expect(wheelDirection(0, 100, true)).toBe(-1);
	});

	it("ignores touchpad noise on the cross axis", () => {
		expect(wheelDirection(0.5, -100, false)).toBe(1);
		expect(wheelDirection(-0.3, 100, false)).toBe(-1);
		expect(wheelDirection(100, -0.5, true)).toBe(-1);
		expect(wheelDirection(-100, 0.5, true)).toBe(1);
	});

	it("treats equal axes as vertical", () => {
		expect(wheelDirection(50, -50, false)).toBe(1);
		expect(wheelDirection(-50, 50, true)).toBe(-1);
	});
});

describe("scrubMove", () => {
	it("accumulates movement below the sensitivity without stepping", () => {
		expect(scrubMove(0, -2, 0, "horizontal", 5)).toEqual({ cumulative: -2, steps: null });
		expect(scrubMove(-2, 2, 0, "horizontal", 5)).toEqual({ cumulative: 0, steps: null });
		expect(scrubMove(0, 4, 0, "horizontal", 5)).toEqual({ cumulative: 4, steps: null });
	});

	it("steps by the move's own movement once the accumulated movement reaches the sensitivity", () => {
		// Four 1px moves, then the fifth reaches 5: it steps by its own 1px and resets.
		let cumulative = 0;
		for (let i = 0; i < 4; i += 1) {
			const move = scrubMove(cumulative, 1, 0, "horizontal", 5);
			expect(move.steps).toBe(null);
			cumulative = move.cumulative;
		}
		expect(scrubMove(cumulative, 1, 0, "horizontal", 5)).toEqual({ cumulative: 0, steps: 1 });
		expect(scrubMove(0, 5, 0, "horizontal", 5)).toEqual({ cumulative: 0, steps: 5 });
	});

	it("steps in both directions (left is negative)", () => {
		expect(scrubMove(-4, -1, 0, "horizontal", 5)).toEqual({ cumulative: 0, steps: -1 });
		expect(scrubMove(0, -10, 0, "horizontal", 2)).toEqual({ cumulative: 0, steps: -10 });
	});

	it("reads only movementX when horizontal", () => {
		expect(scrubMove(0, 0, 10, "horizontal", 2)).toEqual({ cumulative: 0, steps: null });
	});

	it("reads only movementY when vertical, with up as positive", () => {
		expect(scrubMove(0, 10, 0, "vertical", 2)).toEqual({ cumulative: 0, steps: null });
		expect(scrubMove(0, 0, -10, "vertical", 2)).toEqual({ cumulative: 0, steps: 10 });
		expect(scrubMove(0, 0, 4, "vertical", 2)).toEqual({ cumulative: 0, steps: -4 });
	});

	it("steps by zero for a zero-distance move when the sensitivity is 0", () => {
		// The store skips a zero amount, so the value doesn't change (or snap).
		expect(scrubMove(0, 0, 0, "horizontal", 0)).toEqual({ cumulative: 0, steps: 0 });
	});
});

describe("wrapCursorCoordinate", () => {
	it("keeps a coordinate whose center is within the bounds", () => {
		expect(wrapCursorCoordinate(100, 10, 50, 170)).toBe(100);
		// On the bounds themselves.
		expect(wrapCursorCoordinate(40, 10, 50, 170)).toBe(40);
		expect(wrapCursorCoordinate(160, 10, 50, 170)).toBe(160);
	});

	it("wraps past the high bound to the low one", () => {
		expect(wrapCursorCoordinate(5000, 0, 50, 170)).toBe(50);
		expect(wrapCursorCoordinate(161, 10, 50, 170)).toBe(40);
	});

	it("wraps past the low bound to the high one", () => {
		expect(wrapCursorCoordinate(-5000, 0, 50, 170)).toBe(170);
		expect(wrapCursorCoordinate(39, 10, 50, 170)).toBe(160);
	});
});

describe("numberMismatch", () => {
	it.each([
		["an empty value", null, { min: 1 }, undefined],
		["a value in its range", 5, { min: 1, max: 9 }, undefined],
		["one below it", 0, { min: 1 }, "rangeUnderflow"],
		["one above it", 10, { max: 9 }, "rangeOverflow"],
		["one between two steps from min", 2.5, { min: 1 }, "stepMismatch"],
		["one on a decimal step", 0.3, { min: 0, step: 0.1 }, undefined],
		["a large one on a decimal step", 9024745.04, { min: 0, step: 0.01 }, undefined],
		["a large one between two steps", 9024745.045, { min: 0, step: 0.01 }, "stepMismatch"],
		["any step", 2.5, { min: 1, step: "any" }, undefined],
		["steps without a min to count from", 2.5, { step: 1 }, undefined],
	] as const)("reads %s", (_what, value, range, expected) => {
		const all = { min: undefined, max: undefined, step: undefined, ...range };
		expect(numberMismatch(value, all)).toBe(expected);
	});
});
