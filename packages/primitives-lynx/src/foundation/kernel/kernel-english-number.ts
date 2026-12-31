// The number formatter Lynx has until an app gives its own, since Lynx has no Intl: English, plain
// and percent numbers.
import { type NumberFormatter, warn } from "@sohedra/primitives-core/foundation/kernel";

import type { EnglishNumberOptions, NumberPart } from "./kernel-types.js";

/** What `Intl` groups by: three digits from the end. */
const GROUP = 3;

/** The options read below, with the values of them that it formats. */
const KNOWN: Readonly<Record<string, (value: unknown) => boolean>> = {
	style: (value) => value === "decimal" || value === "percent",
	notation: (value) => value === "standard",
	minimumFractionDigits: () => true,
	maximumFractionDigits: () => true,
	useGrouping: (value) => [true, false, "auto", "always"].includes(value as string | boolean),
};

function warnOfTheRest(locales: unknown, options: EnglishNumberOptions) {
	const [language = "en"] = [locales].flat().filter((tag) => typeof tag === "string");
	const isKnown =
		/^en\b/i.test(language) &&
		Object.entries(options).every(([name, value]) => value === undefined || KNOWN[name]?.(value));
	if (isKnown) return;
	warn(
		"Lynx has no Intl, so numbers are formatted as plain English ones, and other options do nothing.",
		"Give Sohedra a formatter with `setLocale` for other languages, currencies and units.",
	);
}

/** `digits` as a whole number, plus one. */
function plusOne(digits: string): string {
	const end = digits.search(/9*$/);
	const carried = "0".repeat(digits.length - end);
	return end === 0
		? `1${carried}`
		: digits.slice(0, end - 1) + (Number(digits[end - 1]) + 1) + carried;
}

/**
 * The digits of `value` before and after its point, moved `shift` places to the right and rounded to
 * `most` after it. It rounds the digits a person reads, as Intl does: 0.145 is 0.15, though its
 * nearest double, which `toFixed` rounds, is a little less.
 */
function roundedDigits(value: number, shift: number, most: number): [string, string] {
	const [mantissa = "", exponent = "0"] = String(value).split("e");
	const [whole = "", rest = ""] = mantissa.split(".");
	const places = rest.length - Number(exponent) - shift;
	let digits = places < 0 ? whole + rest + "0".repeat(-places) : whole + rest;
	let fraction = Math.max(places, 0);
	digits = digits.padStart(fraction + 1, "0");
	if (fraction > most) {
		const cut = digits.length - (fraction - most);
		const roundsUp = digits.charAt(cut) >= "5";
		digits = roundsUp ? plusOne(digits.slice(0, cut)) : digits.slice(0, cut);
		fraction = most;
	}
	const point = digits.length - fraction;
	const integer = digits.slice(0, point).replace(/^0+(?=\d)/, "");
	return [integer, digits.slice(point).padEnd(most, "0")];
}

function integerParts(digits: string, isGrouped: boolean): NumberPart[] {
	if (!isGrouped) return [{ type: "integer", value: digits }];
	const parts: NumberPart[] = [];
	const first = digits.length % GROUP || GROUP;
	for (let start = 0; start < digits.length; start = start === 0 ? first : start + GROUP) {
		if (start > 0) {
			parts.push({ type: "group", value: "," });
		}
		const end = start === 0 ? first : start + GROUP;
		parts.push({ type: "integer", value: digits.slice(start, end) });
	}
	return parts;
}

/** An English formatter of plain and percent numbers, with the parts `Intl.NumberFormat` gives. */
export function englishNumberFormat(
	locales: unknown,
	options: EnglishNumberOptions = {},
): NumberFormatter {
	warnOfTheRest(locales, options);
	const isPercent = options.style === "percent";
	const { minimumFractionDigits: least = 0 } = options;
	const most = options.maximumFractionDigits ?? Math.max(least, isPercent ? 0 : 3);

	function formatToParts(value: number): NumberPart[] {
		const parts: NumberPart[] = [];
		if (value < 0 || Object.is(value, -0)) {
			parts.push({ type: "minusSign", value: "-" });
		}
		if (Number.isNaN(value)) {
			parts.push({ type: "nan", value: "NaN" });
		} else if (!Number.isFinite(value)) {
			parts.push({ type: "infinity", value: "∞" });
		} else {
			const [integer, digits] = roundedDigits(Math.abs(value), isPercent ? 2 : 0, most);
			let fraction = digits;
			while (fraction.length > least && fraction.endsWith("0")) {
				fraction = fraction.slice(0, -1);
			}
			parts.push(...integerParts(integer, options.useGrouping !== false));
			if (fraction !== "") {
				parts.push({ type: "decimal", value: "." }, { type: "fraction", value: fraction });
			}
		}
		if (isPercent) {
			parts.push({ type: "percentSign", value: "%" });
		}
		return parts;
	}

	return {
		formatToParts,
		format: (value) =>
			formatToParts(value)
				.map((part) => part.value)
				.join(""),
	};
}
