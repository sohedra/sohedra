// The OTP field's pure rules: normalizing, replacing and removing characters of a value, and what
// each key does in a slot (moving, deleting, leaving the key to the browser).
import { describe, expect, it, vi } from "vitest";

import {
	getOTPKeyAction,
	normalizeOTPValue,
	normalizeOTPValueWithDetails,
	removeOTPCharacter,
	replaceOTPValue,
	stripOTPWhitespace,
} from "../../../src/components/otp-field/otp-field-rules.js";
import type { OTPKeyFacts } from "../../../src/components/otp-field/otp-field-types.js";

describe("otp utils", () => {
	it("removes whitespace from pasted values", () => {
		expect(stripOTPWhitespace(" 12 3\t4\n5 ")).toBe("12345");
	});

	it("returns an empty string when stripping nullish values", () => {
		expect(stripOTPWhitespace(null)).toBe("");
		expect(stripOTPWhitespace(undefined)).toBe("");
	});

	it("normalizes, filters, and clamps numeric values", () => {
		expect(normalizeOTPValue("1a 2b34c56", 4, "numeric")).toBe("1234");
	});

	it("normalizes alphabetic values", () => {
		expect(normalizeOTPValue("1a 2b3C4", 6, "alpha")).toBe("abC");
	});

	it("normalizes alphanumeric values", () => {
		expect(normalizeOTPValue("A1-B2 c3!", 6, "alphanumeric")).toBe("A1B2c3");
	});

	it("returns an empty string for nullish input values", () => {
		expect(normalizeOTPValue(null, 6, "numeric")).toBe("");
		expect(normalizeOTPValue(undefined, 6, "alpha")).toBe("");
	});

	it("uses custom normalization when validationType is none", () => {
		expect(
			normalizeOTPValue("ab-12 cd", 6, "none", (value) =>
				value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
			),
		).toBe("AB12CD");
	});

	it("applies custom normalization before built-in validation, after whitespace is removed", () => {
		const normalizeValue = vi.fn((value: string) => value.toUpperCase());

		expect(normalizeOTPValue("ab-12 cd!", 6, "alphanumeric", normalizeValue)).toBe("AB12CD");
		expect(normalizeValue).toHaveBeenCalledTimes(1);
		expect(normalizeValue).toHaveBeenCalledWith("ab-12cd!");
	});

	it("lets custom normalization convert digits the numeric validation rejects", () => {
		const toLatinDigits = (value: string) =>
			value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
				String((digit.codePointAt(0) ?? 0) & 0xf),
			);

		expect(normalizeOTPValue("١٢٣٤٥٦", 6, "numeric", toLatinDigits)).toBe("123456");
		expect(normalizeOTPValue("۱۲۳۴۵۶", 6, "numeric", toLatinDigits)).toBe("123456");
	});

	it("lets custom normalization uppercase a dotless i into a letter the validation accepts", () => {
		expect(normalizeOTPValue("a7kı29", 6, "alphanumeric", (value) => value.toUpperCase())).toBe(
			"A7KI29",
		);
	});

	it("reports characters rejected by custom normalization or by the validation after it", () => {
		expect(
			normalizeOTPValueWithDetails("12a", 6, "numeric", (value) => value.replace("2", "")),
		).toEqual(["1", true]);
		expect(normalizeOTPValueWithDetails("١٢", 6, "numeric")).toEqual(["", true]);
		expect(normalizeOTPValueWithDetails("12", 6, "numeric", (value) => value)).toEqual([
			"12",
			false,
		]);
	});

	it("filters custom normalization output through built-in validation", () => {
		expect(normalizeOTPValue("12", 6, "numeric", (value) => `${value}AB`)).toBe("12");
	});

	it("clamps values after custom normalization", () => {
		expect(normalizeOTPValue("123456", 4, "numeric", (value) => `${value}789`)).toBe("1234");
	});

	it("returns an empty string for negative lengths", () => {
		expect(normalizeOTPValue("1234", -1, "none")).toBe("");
	});

	it("replaces values from the middle of the OTP", () => {
		expect(replaceOTPValue("123456", 2, "99", 6, "numeric")).toBe("129956");
	});

	it("replaces values from the first slot", () => {
		expect(replaceOTPValue("123456", 0, "99", 6, "numeric")).toBe("993456");
	});

	it("replaces values at the last slot", () => {
		expect(replaceOTPValue("123456", 5, "9", 6, "numeric")).toBe("123459");
	});

	it("applies custom normalization when replacing OTP values", () => {
		const normalizeValue = vi.fn((value: string) => value.toUpperCase());

		expect(replaceOTPValue("123456", 2, "ab", 6, "alphanumeric", normalizeValue)).toBe("12AB56");
	});

	it("preserves suffix characters when custom normalization removes part of a middle replacement", () => {
		expect(
			replaceOTPValue("1303", 1, "29", 4, "numeric", (value) => value.replace(/[^0-3]/g, "")),
		).toBe("1203");
	});

	it("removes a character from the first slot", () => {
		expect(removeOTPCharacter("1234", 0)).toBe("234");
	});

	it("removes a character from the last slot", () => {
		expect(removeOTPCharacter("1234", 3)).toBe("123");
	});

	it("leaves the value unchanged when removing an out-of-bounds index", () => {
		expect(removeOTPCharacter("1234", 10)).toBe("1234");
	});

	// The rejection flag `onValueInvalid` reads, and code point slicing.
	it("says whether characters were rejected, by validation, normalization or clamping", () => {
		expect(normalizeOTPValueWithDetails("12", 6, "numeric")).toEqual(["12", false]);
		expect(normalizeOTPValueWithDetails("1a", 6, "numeric")).toEqual(["1", true]);
		expect(normalizeOTPValueWithDetails("12", 6, "numeric", () => "1")).toEqual(["1", true]);
		expect(normalizeOTPValueWithDetails("123", 2, "numeric")).toEqual(["12", true]);
	});

	it("never splits a character outside the BMP across slots", () => {
		expect(normalizeOTPValue("😀😀😀", 2, "none")).toBe("😀😀");
	});
});

const key = (name: string, facts: Partial<OTPKeyFacts> = {}): OTPKeyFacts => ({
	key: name,
	ctrlKey: false,
	metaKey: false,
	altKey: false,
	fullSelection: false,
	...facts,
});

const at = (index: number, value: string, extra: { rtl?: boolean; readOnly?: boolean } = {}) => ({
	index,
	length: 6,
	value,
	rtl: extra.rtl ?? false,
	readOnly: extra.readOnly ?? false,
});

describe("getOTPKeyAction", () => {
	it("moves one slot with the arrows, swapped in rtl, without wrapping", () => {
		expect(getOTPKeyAction(key("ArrowRight"), at(1, "12"))).toEqual({ type: "focus", index: 2 });
		expect(getOTPKeyAction(key("ArrowLeft"), at(1, "12"))).toEqual({ type: "focus", index: 0 });
		expect(getOTPKeyAction(key("ArrowLeft"), at(0, "12"))).toEqual({ type: "focus", index: 0 });
		expect(getOTPKeyAction(key("ArrowRight"), at(5, "123456"))).toEqual({
			type: "focus",
			index: 5,
		});
		expect(getOTPKeyAction(key("ArrowLeft"), at(1, "12", { rtl: true }))).toEqual({
			type: "focus",
			index: 2,
		});
	});

	it("goes to the boundaries with Ctrl or Cmd and the arrows, Home, End, ArrowUp and ArrowDown", () => {
		const value = "1234";
		expect(getOTPKeyAction(key("ArrowLeft", { ctrlKey: true }), at(2, value))).toEqual({
			type: "focus",
			index: 0,
		});
		expect(getOTPKeyAction(key("ArrowRight", { metaKey: true }), at(0, value))).toEqual({
			type: "focus",
			index: 4,
		});
		// Alt with Ctrl isn't a boundary move.
		expect(
			getOTPKeyAction(key("ArrowRight", { ctrlKey: true, altKey: true }), at(0, value)),
		).toEqual({ type: "focus", index: 1 });
		expect(getOTPKeyAction(key("Home"), at(3, value))).toEqual({ type: "focus", index: 0 });
		expect(getOTPKeyAction(key("ArrowUp"), at(3, value))).toEqual({ type: "focus", index: 0 });
		expect(getOTPKeyAction(key("End"), at(0, value))).toEqual({ type: "focus", index: 4 });
		expect(getOTPKeyAction(key("ArrowDown"), at(0, "123456"))).toEqual({
			type: "focus",
			index: 5,
		});
	});

	it("only navigates in a read-only field", () => {
		expect(getOTPKeyAction(key("Backspace"), at(1, "1234", { readOnly: true }))).toBeNull();
		expect(getOTPKeyAction(key("Delete"), at(1, "1234", { readOnly: true }))).toBeNull();
		expect(getOTPKeyAction(key("End"), at(1, "1234", { readOnly: true }))).toEqual({
			type: "focus",
			index: 4,
		});
	});

	it("removes the slot's character with Backspace and moves back", () => {
		expect(getOTPKeyAction(key("Backspace"), at(1, "1234"))).toEqual({
			type: "change",
			value: "134",
			focus: 0,
		});
	});

	it("removes the previous character with Backspace from an empty slot", () => {
		expect(getOTPKeyAction(key("Backspace"), at(2, "12"))).toEqual({
			type: "change",
			value: "1",
			focus: 1,
		});
	});

	it("clears every slot with Ctrl or Cmd and Backspace", () => {
		expect(getOTPKeyAction(key("Backspace", { metaKey: true }), at(2, "1234"))).toEqual({
			type: "change",
			value: "",
			focus: 0,
		});
	});

	it("removes the slot's character in place with Delete", () => {
		expect(getOTPKeyAction(key("Delete"), at(1, "1234"))).toEqual({
			type: "change",
			value: "134",
			focus: 1,
		});
	});

	it("moves on when the selected character is typed again, and stays on the last slot", () => {
		expect(getOTPKeyAction(key("2", { fullSelection: true }), at(1, "12"))).toEqual({
			type: "focus",
			index: 2,
		});
		expect(getOTPKeyAction(key("6", { fullSelection: true }), at(5, "123456"))).toEqual({
			type: "focus",
			index: null,
		});
		expect(getOTPKeyAction(key("2"), at(1, "12"))).toBeNull();
		expect(getOTPKeyAction(key("3", { fullSelection: true }), at(1, "12"))).toBeNull();
	});

	it("leaves other keys to the browser", () => {
		expect(getOTPKeyAction(key("Tab"), at(1, "12"))).toBeNull();
		expect(getOTPKeyAction(key("Enter"), at(1, "12"))).toBeNull();
	});
});
