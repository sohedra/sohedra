// Regular expressions Lynx's engine refuses: PrimJS has no `v` or `d` flag, no modifiers (`(?i:…)`)
// and no two groups of one name (ES2022 to ES2025), and refuses `\-` in a class of a `/u` regex
// (see `escapesClassDash`). A literal of one fails the whole thread's script as it parses, so no
// page shows: the build stops at each, in each module as the loaders left the module: the compiled
// output of a component too, and dependencies'. SWC writes a `v` literal as a `RegExp` call, which
// counts as the literal it was. A `RegExp` call written as one throws only where it runs, and a
// library may call it inside a check: a development build warns at it.

import fs from "node:fs";
import path from "node:path";

import type { Rspack } from "@rsbuild/core";
import type { Program } from "acorn";

import type { ScriptParser } from "../../svelte/build/index.ts";
import { scriptParser } from "../../svelte/build/index.ts";
import { PACKAGE_NAME } from "../../wire/index.ts";
import type { RegExpSyntax } from "../diagnostics/catalogue.ts";
import { buildError, buildWarning, placeAt } from "../diagnostics/messages.ts";
import type { Place } from "../diagnostics/messages.ts";

/** A regular expression the engine refuses: its text, why, and where it starts in the code. */
interface RefusedRegExp {
	text: string;
	syntax: RegExpSyntax;
	start: number;
	/** Whether it is a `RegExp` call, in the code as the loaders left it. */
	call: boolean;
}

/**
 * Text that may hold one: a flag after a slash or in a string, a group's name, a modifier, an
 * escaped dash.
 */
const MAYBE = /\/[dgimsuyv]*[dv]|["'][dgimsuyv]*[dv][dgimsuyv]*["']|\(\?(?:<[^=!]|[ims-])|\\-/;

/** A modifier group: `(?i:`, `(?-m:`, `(?ims-s:`, not escaped. */
const MODIFIER = /(?<!\\)(?:\\\\)*\(\?(?:[ims]+(?:-[ims]*)?|-[ims]+):/;

/** A named group's name, not escaped and not in a class. */
const GROUP_NAME = /\\.|\[(?:\\.|[^\]\\])*\]|\(\?<([^>=!][^>]*)>/g;

/** Why the engine refuses a pattern with these flags, if it does. */
function syntaxOf(pattern: string | undefined, flags: string): RegExpSyntax | undefined {
	if (flags.includes("v")) return "v_flag";
	if (flags.includes("d")) return "d_flag";
	if (pattern === undefined) return undefined;
	if (MODIFIER.test(pattern)) return "modifier";
	const names = [...pattern.matchAll(GROUP_NAME)].flatMap((match) => match[1] ?? []);
	if (new Set(names).size < names.length) return "duplicate_group";
	if (flags.includes("u") && escapesClassDash(pattern)) return "class_dash_escape";
	return undefined;
}

/**
 * Whether `pattern` has `\-` in a character class: `[a\-z]`, and not `[a\\-z]`.
 *
 * @workaround primjs-class-dash-escape-check kind=lynx-bug upstream=https://github.com/lynx-family/primjs/issues/530 delete-when="PrimJS accepts \- in a /u character class"
 */
function escapesClassDash(pattern: string): boolean {
	let inClass = false;
	for (let index = 0; index < pattern.length; index++) {
		const char = pattern[index];
		if (char === "\\") {
			if (inClass && pattern[index + 1] === "-") return true;
			index++;
		} else if (char === "[") inClass = true;
		else if (char === "]") inClass = false;
	}
	return false;
}

/** A node of the parser's tree, as far as this reads it. */
interface Node {
	type: string;
	start: number;
	end: number;
	value?: unknown;
	regex?: { pattern: string; flags: string };
	callee?: Node;
	name?: string;
	arguments?: Node[];
}

/** The value of a string literal, if `node` is one. */
function stringOf(node: Node | undefined): string | undefined {
	return node?.type === "Literal" && typeof node.value === "string" ? node.value : undefined;
}

/** The regular expressions the engine refuses in `code`: none where it does not parse. */
export function refusedRegExps(code: string, parse: ScriptParser): RefusedRegExp[] {
	if (!MAYBE.test(code)) return [];
	let program: Program;
	try {
		program = parse(code, false);
	} catch {
		// A module the parser can't read is not this check's to report: the bundler reports it.
		return [];
	}
	const found: RefusedRegExp[] = [];
	const visit = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const item of value) visit(item);
			return;
		}
		if (typeof value !== "object" || value === null) return;
		// Boundary: the walk reaches each node through `Object.entries`, which types none.
		const node = value as Node;
		let syntax: RegExpSyntax | undefined;
		const call =
			(node.type === "CallExpression" || node.type === "NewExpression") &&
			node.callee?.type === "Identifier" &&
			node.callee.name === "RegExp";
		if (node.regex) syntax = syntaxOf(node.regex.pattern, node.regex.flags);
		else if (call)
			syntax = syntaxOf(stringOf(node.arguments?.[0]), stringOf(node.arguments?.[1]) ?? "");
		if (syntax)
			found.push({ text: code.slice(node.start, node.end), syntax, start: node.start, call });
		for (const [key, child] of Object.entries(node)) if (key !== "loc") visit(child);
	};
	visit(program);
	return found;
}

/**
 * Where `text` is in `file` as written, which the loaders may have changed: the place of its first
 * appearance, or of its pattern when SWC wrote a literal as a call, and whether it is that literal.
 */
function placeOf(
	file: string,
	found: RefusedRegExp,
): { place: Place; literal: boolean } | undefined {
	let text: string;
	try {
		text = fs.readFileSync(file, "utf8");
	} catch {
		return undefined;
	}
	const pattern = /^(?:new )?RegExp\("((?:\\.|[^"\\])*)"/.exec(found.text)?.[1];
	const needles: [string, boolean][] = [
		[found.text, !found.call],
		...(pattern === undefined
			? []
			: [[`/${JSON.parse(`"${pattern}"`) as string}/`, true] as [string, boolean]]),
	];
	for (const [needle, literal] of needles) {
		const offset = text.indexOf(needle);
		if (offset !== -1) return { place: placeAt({ file, text }, offset), literal };
	}
	return undefined;
}

/**
 * Fails the build at each regular expression literal the engine refuses, once per place, and in a
 * development build warns at each `RegExp` call of one.
 */
export class EngineRegExpsPlugin {
	readonly development: boolean;

	constructor({ development }: { development: boolean }) {
		this.development = development;
	}

	apply(compiler: Rspack.Compiler): void {
		const name = `${PACKAGE_NAME}:engine-regexps`;
		const parse = scriptParser();
		compiler.hooks.thisCompilation.tap(name, (compilation) => {
			compilation.hooks.finishModules.tap(name, (modules) => {
				const reported = new Set<string>();
				for (const module of modules) {
					// Boundary: a normal module has its file, and its code as the loaders left it.
					const { resource } = module as { resource?: unknown };
					const code = module.originalSource()?.source();
					if (typeof resource !== "string" || typeof code !== "string") continue;
					for (const found of refusedRegExps(code, parse)) {
						const located = placeOf(resource, found);
						const literal = located?.literal ?? !found.call;
						if (!literal && !this.development) continue;
						const key = located?.place.where ?? `${resource}\0${found.text}`;
						if (reported.has(key)) continue;
						reported.add(key);
						const file = path.relative(compiler.context, resource);
						const report = {
							details: { regexp: found.text, syntax: found.syntax },
							place: located && {
								...located.place,
								where: located.place.where.replace(resource, file),
							},
						};
						if (literal)
							compilation.errors.push(
								Object.assign(
									new compiler.webpack.WebpackError(
										buildError({ code: "regexp_refused", ...report }).message,
									),
									{ stack: "" },
								),
							);
						else
							compilation.warnings.push(
								Object.assign(
									new compiler.webpack.WebpackError(
										buildWarning({ code: "regexp_refused_call", ...report }).message,
									),
									{ stack: "" },
								),
							);
					}
				}
			});
		});
	}
}
