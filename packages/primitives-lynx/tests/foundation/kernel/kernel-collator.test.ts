// The texts Lynx takes for the same, against `Intl.Collator`, which it stands in for.
import { describe, expect, it } from "vitest";

import { searchCollator } from "../../../src/foundation/kernel/kernel-collator.js";

const FILTER = { usage: "search", sensitivity: "base", ignorePunctuation: true } as const;

/** The letters of the scripts it knows, each by itself. */
const LETTERS = [
	[0x41, 0x7a],
	[0xc0, 0x24f],
	[0x386, 0x3ce],
	[0x400, 0x45f],
	[0x1e00, 0x1eff],
]
	.flatMap(([first = 0, last = 0]) =>
		Array.from({ length: last - first + 1 }, (_, index) => String.fromCharCode(first + index)),
	)
	.filter((letter) => /\p{L}/u.test(letter));
const PLAIN =
	"abcdefghijklmnopqrstuvwxyzαβγδεζηθικλμνξοπρστυφχψωабвгдежзийклмнопрстуфхцчшщъыьэюя".split("");

describe("searchCollator", () => {
	it("finds every letter under the plain one Intl does", () => {
		const own = searchCollator(FILTER);
		const intl = new Intl.Collator("en", FILTER);
		const plainOf = (collator: { compare(a: string, b: string): number }, letter: string) =>
			PLAIN.find((plain) => collator.compare(plain, letter) === 0);
		const differing = LETTERS.filter((letter) => plainOf(own, letter) !== plainOf(intl, letter));
		expect(differing).toEqual([]);
	});

	it.each([
		["Crème brûlée", "creme brulee"],
		["São Paulo", "SAO PAULO"],
		["e\u0301te\u0301", "été"],
		["Łódź", "lodz"],
		["rock-'n'-roll", "rock n roll"],
		["Ελλάδα", "ελλαδα"],
	])("takes %s for %s", (a, b) => {
		expect(searchCollator(FILTER).compare(a, b)).toBe(0);
		expect(new Intl.Collator("en", FILTER).compare(a, b)).toBe(0);
	});

	it.each([
		{ sensitivity: "base", same: ["a|A", "a|á"] },
		{ sensitivity: "accent", same: ["a|A"] },
		{ sensitivity: "case", same: ["a|á"] },
		{ sensitivity: "variant", same: [] },
	])("tells apart what sensitivity $sensitivity does", ({ sensitivity, same }) => {
		const { compare } = searchCollator({ sensitivity });
		const pairs = ["a|A", "a|á", "a|b", "a b|ab"];
		expect(pairs.filter((pair) => compare(...(pair.split("|") as [string, string])) === 0)).toEqual(
			same,
		);
	});

	it("tells which text comes first, and a longer one from its start", () => {
		const { compare } = searchCollator(FILTER);
		expect([compare("apple", "banana"), compare("b", "A"), compare("app", "apple")]).toEqual([
			-1, 1, -1,
		]);
	});
});
