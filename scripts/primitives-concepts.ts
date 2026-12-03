// The checks of contributing/concepts.md: where a settled concept has one way to do its job and a
// script can see the other ways. No `$derived` of a literal; no class in core that extends another,
// outside the handle files; no `as unknown as` in the popup job or a popup kind's folder.
//
//   node scripts/primitives-concepts.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PRIMITIVES } from "./primitives-layout.ts";
import { sourceFiles } from "./source-files.ts";

const LITERAL = String.raw`(?:true|false|null|undefined|-?\d[\d_.]*|"[^"\n]*"|'[^'\n]*'|\x60[^\x60$]*\x60|\[\s*\]|\{\s*\})`;
const DERIVED_LITERAL = new RegExp(
	String.raw`\$derived(?:\(\s*|\.by\(\s*\(\)\s*=>\s*)${LITERAL}\s*,?\s*\)`,
	"g",
);
const CLASS = /\bclass\s+([A-Z]\w*)\s*/g;
const UNKNOWN_CAST = /\bas\s+unknown\s+as\b/g;
const HANDLE_FILE = /-handle\.(?:svelte\.)?ts$/;
const BEHAVIOR_FILE = "packages/primitives-core/src/foundation/popup/popup-behavior.ts";

/** Findings the checks allow by reason, keyed `<file>#<rule>`, or "todo:" for one to fix. */
const EXEMPTIONS: Record<string, string> = {};

/** Where the primitives packages of `root` do a settled concept's job another way. */
export function checkPrimitivesConcepts(root: string): string[] {
	const findings: Finding[] = [];
	const kinds = popupKindFolders(root);
	for (const pkg of PRIMITIVES) {
		const src = join(root, "packages", pkg, "src");
		if (!existsSync(src)) continue;
		for (const { file, path } of sourceFiles(root, { under: src, names: /\.(?:ts|svelte)$/ })) {
			const { code } = codeText(readFileSync(path, "utf8"), file, { strings: true });
			const lineOf = (index: number): number => code.slice(0, index).split("\n").length;
			for (const found of code.matchAll(DERIVED_LITERAL)) {
				findings.push({
					key: `${file}#derived-literal`,
					message: `${file}:${lineOf(found.index)}: a \`$derived\` of a literal never changes. Make it a plain field or a constant (contributing/architecture.md § Stores).`,
				});
			}
			if (pkg === "primitives-core" && !HANDLE_FILE.test(file)) {
				for (const found of code.matchAll(CLASS)) {
					if (!extendsAnother(code, found.index + found[0].length)) continue;
					findings.push({
						key: `${file}#extends`,
						message: `${file}:${lineOf(found.index)}: ${found[1]} extends another class. A store owns what it shares instead; only a handle extends the handle base (contributing/architecture.md § Stores).`,
					});
				}
			}
			const area = /\/src\/(?:components\/([a-z0-9-]+)|foundation\/(popup))\//.exec(file);
			if (area !== null && (area[2] !== undefined || kinds.has(area[1]!))) {
				for (const found of code.matchAll(UNKNOWN_CAST)) {
					findings.push({
						key: `${file}#unknown-cast`,
						message: `${file}:${lineOf(found.index)}: \`as unknown as\` in a popup. Give the value a type that fits, such as the pipeline's own details type (contributing/concepts.md, "Popup kinds").`,
					});
				}
			}
		}
	}
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-concepts.ts");
}

/**
 * Whether the class whose name ends at `at` in `code` extends another: its `extends` comes after
 * its type parameters, whose own `extends` are constraints.
 */
function extendsAnother(code: string, at: number): boolean {
	let index = at;
	if (code[index] === "<") {
		let depth = 0;
		for (; index < code.length; index++) {
			const char = code[index];
			if (char === "<") depth++;
			// An arrow's `>` in a parameter's type closes nothing.
			if (char === ">" && code[index - 1] !== "=" && --depth === 0) break;
		}
		index++;
	}
	return /^\s*extends\b/.test(code.slice(index, index + 40));
}

/**
 * The component folders of the popup kinds: one per row of the behaviour table, and each folder
 * built on one of them (AlertDialog on Dialog).
 */
function popupKindFolders(root: string): Set<string> {
	const path = join(root, BEHAVIOR_FILE);
	if (!existsSync(path)) return new Set();
	const table = /POPUP_BEHAVIOR = \{([\s\S]*?)\n\} as const/.exec(readFileSync(path, "utf8"))?.[1];
	const rows = [...(table ?? "").matchAll(/^\t(\w+): \{/gm)].map((found) =>
		found[1]!.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
	);
	const kinds = new Set(rows);
	for (const pkg of PRIMITIVES) {
		const components = join(root, "packages", pkg, "src/components");
		if (!existsSync(components)) continue;
		for (const folder of readdirSync(components)) {
			const files = sourceFiles(root, {
				under: join(components, folder),
				names: /\.(?:ts|svelte)$/,
			});
			const builtOn = files.some(({ path: file }) =>
				rows.some((row) => readFileSync(file, "utf8").includes(`from "../${row}/`)),
			);
			if (builtOn) kinds.add(folder);
		}
	}
	return kinds;
}

if (import.meta.main) {
	const problems = checkPrimitivesConcepts(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
