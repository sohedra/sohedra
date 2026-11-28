// Lynx's engine (PrimJS) refuses `\-` in a character class of a `/u` regex: a literal of one fails
// the whole thread's script as it parses. Svelte's tag-name regex has one, and the build writes it
// as `\u002D`, which means the same.

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { describe, expect, it } from "@rstest/core";
import * as acorn from "acorn";

import { refusedRegExps } from "../../../../src/build/plugin/engine-regexps.ts";
import {
	isPrimjsRegexFile,
	PRIMJS_REGEX_REWRITES,
	rewritePrimjsRegex,
	scriptParser,
} from "../../../../src/svelte/build/index.ts";

const require = createRequire(import.meta.url);
const svelteRoot = path.dirname(require.resolve("svelte/package.json"));
const parse = scriptParser(path.resolve(import.meta.dirname, "../../../.."));

const utilsFile = path.join(svelteRoot, "src/utils.js");
const serverFile = path.join(svelteRoot, "src/internal/server/index.js");
const utils = fs.readFileSync(utilsFile, "utf8");

/** The regex literals of `code`, as written. */
function regexes(code: string): { pattern: string; flags: string }[] {
	const found: { pattern: string; flags: string }[] = [];
	acorn.parse(code, {
		ecmaVersion: "latest",
		sourceType: "module",
		onToken(token) {
			// Boundary: acorn's `Token` type has no `value`, which a regex token holds as its pattern
			// and flags.
			const { value } = token as { value?: { pattern: string; flags: string } };
			if (token.type.label === "regexp" && value) found.push(value);
		},
	});
	return found;
}

/** The tag-name regex of `code`: the one literal that starts as Svelte's does. */
function tagNameRegex(code: string): RegExp {
	const found = regexes(code).filter(({ pattern }) => pattern.startsWith("^[a-zA-Z][a-zA-Z0-9]*("));
	expect(found).toHaveLength(1);
	// Boundary: the length check above is not one the compiler reads.
	const [{ pattern, flags }] = found as [{ pattern: string; flags: string }];
	return new RegExp(pattern, flags);
}

/** The rewritten text of `file`, which must be one the build rewrites. */
function rewritten(source: string, file: string): string {
	const result = rewritePrimjsRegex(source, file);
	if (typeof result !== "string") throw new Error(`the rewrite did not apply to ${file}`);
	return result;
}

describe("Svelte's tag-name regex", () => {
	it("has `\\-` in a class of a /u regex, which the engine refuses", () => {
		expect(refusedRegExps(utils, parse).map(({ syntax }) => syntax)).toEqual(["class_dash_escape"]);
	});

	it("is rewritten with only its `\\-` changed, to `\\u002D`", () => {
		expect(utils.split(".\\-_").length).toBe(2);
		expect(rewritten(utils, utilsFile)).toBe(utils.replace(".\\-_", ".\\u002D_"));
	});

	it("keeps its u flag and its astral range", () => {
		const regex = tagNameRegex(rewritten(utils, utilsFile));
		expect(regex.flags).toBe("u");
		expect(regex.source).toContain("\\u{10000}-\\u{EFFFF}");
	});

	it("leaves no regex in the file that the engine refuses", () => {
		expect(refusedRegExps(rewritten(utils, utilsFile), parse)).toEqual([]);
	});

	it("matches the tag names Svelte's does", () => {
		const svelte = tagNameRegex(utils);
		const ours = tagNameRegex(rewritten(utils, utilsFile));
		const names = [
			"view",
			"my-el",
			"a.b-c_d",
			"x-a.b-c_d",
			"x-",
			"x--y",
			"my-élément",
			"x-日本",
			"x-😀",
			"x-\u{EFFFF}",
			"x-\u{F0000}",
			"x-\uD800",
			"x-a b",
			"1x",
			"-x",
			"x_y",
			"x.y",
			"",
		];
		expect(names.map((name) => ours.test(name))).toEqual(names.map((name) => svelte.test(name)));
		expect(["my-el", "x-a.b-c_d", "my-élément", "x-😀"].every((name) => ours.test(name))).toBe(
			true,
		);
		expect(["a.b-c_d", "x-\u{F0000}", "x-a b", "1x", "-x"].some((name) => ours.test(name))).toBe(
			false,
		);
	});

	it("is reported when Svelte's declaration has moved", () => {
		const source = utils.replace("REGEX_VALID_TAG_NAME", "RENAMED");
		expect(rewritePrimjsRegex(source, utilsFile)).toEqual({ missing: "REGEX_VALID_TAG_NAME" });
	});
});

describe("the files the build rewrites", () => {
	it("are Svelte's utils.js alone", () => {
		expect(PRIMJS_REGEX_REWRITES.map(({ file, name }) => [file, name])).toEqual([
			["utils.js", "REGEX_VALID_TAG_NAME"],
		]);
	});

	it("leave out the server runtime, whose astral regex the engine compiles", () => {
		const server = fs.readFileSync(serverFile, "utf8");
		expect(regexes(server).some(({ pattern }) => pattern.includes("\\u{10FFFF}"))).toBe(true);
		expect(rewritePrimjsRegex(server, serverFile)).toBeUndefined();
		expect(refusedRegExps(server, parse)).toEqual([]);
	});

	it("leave every other file alone, and say it is not one of them", () => {
		expect(rewritePrimjsRegex("const a = 1;", "/app/src/other.js")).toBeUndefined();
	});
});

describe("isPrimjsRegexFile", () => {
	it("takes the file of Svelte's `src` folder the rewrite is for, with either separator", () => {
		expect(isPrimjsRegexFile("/app/node_modules/svelte/src/utils.js", "utils.js")).toBe(true);
		expect(isPrimjsRegexFile("C:\\app\\node_modules\\svelte\\src\\utils.js", "utils.js")).toBe(
			true,
		);
	});

	it("takes no other file: a longer folder name, another file, a file of another folder", () => {
		expect(isPrimjsRegexFile("/app/node_modules/my-svelte/src/utils.js", "utils.js")).toBe(false);
		expect(isPrimjsRegexFile("/app/node_modules/svelte/src/other.js", "utils.js")).toBe(false);
		expect(isPrimjsRegexFile("/app/node_modules/svelte/src/internal/utils.js", "utils.js")).toBe(
			false,
		);
		expect(isPrimjsRegexFile("/app/node_modules/svelte/src/utilsXjs", "utils.js")).toBe(false);
	});
});
