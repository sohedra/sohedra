// The zero BigInt literals of a main-thread script, which the build writes as `BigInt(0)`: each that
// is a value, in every spelling, and not a name of a property or a method.

import { describe, expect, it } from "@rstest/core";

import { zeroBigInts } from "../../../../src/build/plugin/bigint-zero.ts";
import { scriptParser } from "../../../../src/svelte/build/index.ts";

const parse = scriptParser();

/** The text of each zero BigInt literal `zeroBigInts` finds in `code`. */
const found = (code: string): string[] =>
	zeroBigInts(code, parse).map(({ start, end }) => code.slice(start, end));

describe("the zero BigInt literals", () => {
	it("are each one that is zero, in every spelling", () => {
		expect(found("f(0n, -0n, 0x0n, 0o0_0n, 0b0n, 1n, 10n, 0x10n, 0, '0n');")).toEqual([
			"0n",
			"0n",
			"0x0n",
			"0o0_0n",
			"0b0n",
		]);
	});

	it("are values, and not the names of properties or methods", () => {
		expect(found("({ 0n: 1, [0n]: 2, 3: 0n }); class A { 0n() {} 0n = 1; [0n] = 0n; }")).toEqual([
			"0n",
			"0n",
			"0n",
			"0n",
		]);
	});

	it("are none in a script without one", () => {
		expect(found("const a = 10n; // 0n")).toEqual([]);
	});
});
