// The checks of the "Reactivity: tracking" rule (packages/primitives-core/ARCHITECTURE.md § Rules).
// A constructor runs in component setup, where nothing tracks: an `untrack(` directly in its body
// needs a comment above it that starts with "Untracked:". A `watch` callback already runs
// untracked, so no `untrack(` in it; and `getAbortSignal()` there belongs to the watch's effect, so it returns a cleanup instead.
//
//   node scripts/primitives-tracking.ts

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { type Comment, codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PRIMITIVES } from "./primitives-layout.ts";
import { sourceFiles } from "./source-files.ts";

const CONSTRUCTOR = /\bconstructor\s*\(/g;
const WATCH = /\bwatch(?:\.pre)?\s*\(/g;
const UNTRACK = /\buntrack\s*\(/g;
const ABORT_SIGNAL = /\bgetAbortSignal\s*\(/g;
// The words before a `(` that opens a condition or a loop, not a function's parameters.
const STATEMENT = /\b(?:if|for|while|switch|catch|return|typeof|await)\s*$/;

/** Findings the checks allow by reason, keyed `<file>#<rule>`, or "todo:" for one to fix. */
const EXEMPTIONS: Record<string, string> = {};

/** Where the primitives packages of `root` untrack where nothing tracks. */
export function checkPrimitivesTracking(root: string): string[] {
	const findings: Finding[] = [];
	for (const pkg of PRIMITIVES) {
		const src = join(root, "packages", pkg, "src");
		if (!existsSync(src)) continue;
		for (const { file, path } of sourceFiles(root, { under: src, names: /\.(?:ts|svelte)$/ })) {
			const { code, comments } = codeText(readFileSync(path, "utf8"), file, { strings: true });
			const lineOf = (index: number): number => code.slice(0, index).split("\n").length;
			for (const found of code.matchAll(CONSTRUCTOR)) {
				const params = closing(code, found.index + found[0].length - 1);
				const open = code.indexOf("{", params);
				if (open === -1 || code.slice(params + 1, open).trim() !== "") continue;
				for (const at of matchesIn(code, UNTRACK, open + 1, closing(code, open))) {
					if (nested(code, open + 1, at) || marked(code, comments, lineOf(at))) continue;
					findings.push({
						key: `${file}#constructor-untrack`,
						message: `${file}:${lineOf(at)}: \`untrack\` in a constructor, where nothing tracks. Remove it, or say why above it with "Untracked:" (a store built inside a \`$derived\`) (primitives-core/ARCHITECTURE.md § Effects).`,
					});
				}
			}
			for (const found of code.matchAll(WATCH)) {
				const callback = secondArgument(code, found.index + found[0].length - 1);
				if (callback === undefined) continue;
				for (const at of matchesIn(code, UNTRACK, ...callback)) {
					findings.push({
						key: `${file}#watch-untrack`,
						message: `${file}:${lineOf(at)}: \`untrack\` in a \`watch\` callback, which already runs untracked. Remove it (primitives-core/ARCHITECTURE.md § Effects).`,
					});
				}
				for (const at of matchesIn(code, ABORT_SIGNAL, ...callback)) {
					findings.push({
						key: `${file}#watch-abort-signal`,
						message: `${file}:${lineOf(at)}: \`getAbortSignal()\` in a \`watch\` callback aborts whenever a source re-runs the watch. Return a cleanup instead (primitives-core/ARCHITECTURE.md § Effects).`,
					});
				}
			}
		}
	}
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-tracking.ts");
}

/** The starts of the matches of `pattern` in `code` between `from` and `to`. */
function matchesIn(code: string, pattern: RegExp, from: number, to: number): number[] {
	return [...code.slice(from, to).matchAll(pattern)].map((found) => from + found.index);
}

/** The index of the bracket that closes the one at `open` (the end of `code` if none does). */
function closing(code: string, open: number): number {
	let depth = 0;
	for (let index = open; index < code.length; index++) {
		const char = code[index]!;
		if ("([{".includes(char)) depth++;
		else if (")]}".includes(char) && --depth === 0) return index;
	}
	return code.length;
}

/** The span of the second argument of the call whose `(` is at `open`, if it has one. */
function secondArgument(code: string, open: number): [number, number] | undefined {
	const end = closing(code, open);
	let depth = 0;
	let start: number | undefined;
	for (let index = open + 1; index < end; index++) {
		const char = code[index]!;
		if ("([{".includes(char)) depth++;
		else if (")]}".includes(char)) depth--;
		else if (char === "," && depth === 0) {
			if (start !== undefined) return [start, index];
			start = index + 1;
		}
	}
	return start === undefined ? undefined : [start, end];
}

/** Whether `at` sits in a function nested in the body that starts at `from`. */
function nested(code: string, from: number, at: number): boolean {
	// Each open bracket, and whether it starts a function's body or an arrow's expression.
	const open: boolean[] = [];
	let arrows: number[] = [];
	for (let index = from; index < at; index++) {
		const char = code[index]!;
		if (char === "=" && code[index + 1] === ">") {
			const next = code.slice(index + 2).trimStart()[0];
			if (next !== "{") arrows.push(open.length);
		} else if ("([{".includes(char)) {
			const before = code.slice(Math.max(from, index - 200), index).trimEnd();
			open.push(char === "{" && (before.endsWith("=>") || functionHead(before)));
		} else if (")]}".includes(char)) {
			open.pop();
			arrows = arrows.filter((depth) => depth <= open.length);
		} else if (",;".includes(char)) {
			arrows = arrows.filter((depth) => depth < open.length);
		}
	}
	return open.includes(true) || arrows.length > 0;
}

/** Whether `before`, the code before a `{`, ends with a function's or a method's parameters. */
function functionHead(before: string): boolean {
	const withoutType = before.replace(/\)\s*:\s*[^(){};]+$/, ")");
	if (!withoutType.endsWith(")")) return false;
	let depth = 0;
	for (let index = withoutType.length - 1; index >= 0; index--) {
		const char = withoutType[index];
		if (char === ")") depth++;
		else if (char === "(" && --depth === 0) return !STATEMENT.test(withoutType.slice(0, index));
	}
	return false;
}

/** Whether a comment starting with "Untracked:" sits above `line`, with no blank line between. */
function marked(code: string, comments: Comment[], line: number): boolean {
	const lines = code.split("\n");
	for (let above = line - 1; above > 0; above--) {
		const comment = comments.find(({ start, end }) => start <= above && above <= end);
		if (comment !== undefined) {
			if (/^\s*(?:\/\/|\/?\*+)\s*Untracked:/m.test(comment.text)) return true;
			above = comment.start;
			continue;
		}
		if (lines[above - 1]!.trim() === "") return false;
	}
	return false;
}

if (import.meta.main) {
	const problems = checkPrimitivesTracking(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
