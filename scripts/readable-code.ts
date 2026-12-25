// Code written to be read, in the packages that opt in: the patterns oxlint has no rule for. oxlint
// checks the rest (the package's `.oxlintrc.jsonc`).
//
//   node scripts/readable-code.ts

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { codeText } from "./code-text.ts";
import { sourceFiles } from "./source-files.ts";

/** The packages whose `src/` and `tests/` keep to the readable-code rules. */
export const READABLE_PACKAGES = ["binding-lynx"];

/** A condition or loop head, with the parentheses in it. */
const HEAD = String.raw`\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)`;

const PATTERNS: { pattern: RegExp; problem: string }[] = [
	{
		// `...(flag && { key })`, `...(value || {})`
		pattern: /\.\.\.\(\s*[^()]*?\s(?:&&|\|\|)\s/,
		problem: "spreads an object behind a condition: build the object, then add the key in an `if`.",
	},
	{
		// `...(flag ? { key } : {})`
		pattern: /\.\.\.\([^()]*\?[^()]*:\s*\{\s*\}\s*\)/,
		problem: "spreads an object behind a condition: build the object, then add the key in an `if`.",
	},
	{
		// `for (const tree of [this.shown, this.next])`; a copy (`of [...set]`) is a real loop.
		pattern: /\bfor\s*\(\s*(?:const|let)\s[^;]*?\sof\s+\[(?!\s*\.\.\.)/,
		problem: "loops over a list written out to save a line: write each step.",
	},
	{
		// `if (warn) for (const warning of warnings) show(warning);`
		pattern: /^\s*(?:\}?\s*else\s+)?(?:if|for|while)\s*\(.*\)\s+(?:if|for|while|do|switch|try)\b/,
		problem: "stacks one statement on another on a line: give each its own block.",
	},
	{
		// `if (ready) start();`; a guard (`if (ready) return;`) may stay on its line.
		pattern: new RegExp(String.raw`^\s*if\s*${HEAD}\s+(?!\{|(?:return|continue|break|throw)\b)\S`),
		problem: "does something on the line of its `if`: give it braces.",
	},
	{
		// `else start();`, `else if (ready) return;`
		pattern: new RegExp(String.raw`\belse\s+(?!\{|if\b)\S|\belse\s+if\s*${HEAD}\s+(?!\{)\S`),
		problem: "hides a branch of an `if` and `else` at the end of a line: give each its braces.",
	},
	{
		// `for (const tree of trees) tree.clear();`
		pattern: new RegExp(String.raw`^\s*(?:for|while)\s*${HEAD}\s+(?!\{)\S`),
		problem: "does something on the line of its loop: give it braces.",
	},
	{
		// `(text) =>` with its expression on the next line
		pattern: /=>\s*$/,
		problem: "has an arrow function too long for one line: give its body braces.",
	},
];

/** Where an opted-in package writes a pattern a reader has to decode. */
export function checkReadableCode(root: string): string[] {
	const problems: string[] = [];
	for (const pkg of READABLE_PACKAGES) {
		for (const folder of ["src", "tests"]) {
			const under = join(root, "packages", pkg, folder);
			if (!existsSync(under)) continue;
			for (const { file, path } of sourceFiles(root, { under, names: /\.(?:ts|svelte)$/ })) {
				const { code } = codeText(readFileSync(path, "utf8"), file, { strings: true });
				const lines = code.split("\n");
				for (const [index, line] of lines.entries()) {
					for (const { pattern, problem } of PATTERNS) {
						if (pattern.test(line)) problems.push(`${file}:${index + 1} ${problem}`);
					}
				}
			}
		}
	}
	return problems;
}

if (import.meta.main) {
	const problems = checkReadableCode(".");
	if (problems.length > 0) {
		console.error(problems.join("\n"));
		process.exit(1);
	}
}
