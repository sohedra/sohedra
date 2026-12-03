// The checks of contributing/concepts.md: where a settled concept has one way to do its job and a
// script can see the other ways. No `$derived` of a literal; no class in core that extends another,
// except a handle class in its handle file; no `as unknown as` in popup code (the jobs a popup
// owns and the popup kinds' folders).
//
//   node scripts/primitives-concepts.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PRIMITIVES } from "./primitives-layout.ts";
import { sourceFiles } from "./source-files.ts";

const LITERAL = String.raw`(?:true|false|null|undefined|-?\d[\d_.]*|"[^"\n]*"|'[^'\n]*'|\x60[^\x60$]*\x60|\[\s*\]|\{\s*\})`;
// The arrow's body: the literal, the literal in parentheses, or a block that returns it.
const BODY = String.raw`(?:${LITERAL}|\(\s*${LITERAL}\s*\)|\{\s*return\s+${LITERAL}\s*;?\s*\})`;
const DERIVED_LITERAL = new RegExp(
	String.raw`\$derived(?:<[^()]*?>)?(?:\(\s*${LITERAL}|\.by(?:<[^()]*?>)?\(\s*\(\)\s*(?::[^=]+?)?=>\s*${BODY})\s*,?\s*\)`,
	"g",
);
const CLASS = /\bclass\b(?:\s+(?!extends\b)([A-Za-z_$][\w$]*))?\s*/g;
const UNKNOWN_CAST = /\bas\s+unknown\s+as\b/g;
const HANDLE_FILE = /-handle\.(?:svelte\.)?ts$/;
const BEHAVIOR_FILE = "packages/primitives-core/src/foundation/popup/popup-behavior.ts";
// The jobs whose code serves only popups; the `as unknown as` check covers them and the kinds.
const POPUP_JOBS = new Set(["popup", "dismiss", "hover", "focus", "position", "portal"]);

/** Findings the checks allow by reason, keyed `<file>#<rule>`, or "todo:" for one to fix. */
const EXEMPTIONS: Record<string, string> = {};

/** Where the primitives packages of `root` do a settled concept's job another way. */
export function checkPrimitivesConcepts(root: string): string[] {
	const findings: Finding[] = [];
	const kinds = popupKindFolders(root);
	if (kinds === undefined) {
		return [
			`${BEHAVIOR_FILE}: no rows found in POPUP_BEHAVIOR. Update the parser in scripts/primitives-concepts.ts.`,
		];
	}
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
			if (pkg === "primitives-core") {
				for (const found of code.matchAll(CLASS)) {
					const name = found[1];
					if (HANDLE_FILE.test(file) && name?.endsWith("Handle")) continue;
					if (!extendsAnother(code, found.index + found[0].length)) continue;
					findings.push({
						key: `${file}#extends`,
						message: `${file}:${lineOf(found.index)}: ${name ?? "A class expression"} extends another class. A store owns what it shares instead; only a handle extends the handle base (contributing/architecture.md § Stores).`,
					});
				}
			}
			const area = /\/src\/(components|foundation)\/([a-z0-9-]+)\//.exec(file);
			const isPopup =
				area?.[1] === "components" ? kinds.has(area[2]!) : POPUP_JOBS.has(area?.[2] ?? "");
			if (isPopup) {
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
 * built on one of them (AlertDialog on Dialog). `undefined` when the table has no row this reads.
 */
function popupKindFolders(root: string): Set<string> | undefined {
	const path = join(root, BEHAVIOR_FILE);
	if (!existsSync(path)) return new Set();
	const table = /POPUP_BEHAVIOR = \{([\s\S]*?)\n\} as const/.exec(readFileSync(path, "utf8"))?.[1];
	const rows = [...(table ?? "").matchAll(/^\t(\w+): \{/gm)].map((found) =>
		found[1]!.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
	);
	if (rows.length === 0) return undefined;
	const kinds = new Set(rows);
	for (const pkg of PRIMITIVES) {
		const components = join(root, "packages", pkg, "src/components");
		if (!existsSync(components)) continue;
		for (const folder of readdirSync(components)) {
			const files = sourceFiles(root, {
				under: join(components, folder),
				names: /\.(?:ts|svelte)$/,
			});
			const builtOn = files.some(({ path: file }) => {
				const text = readFileSync(file, "utf8");
				return rows.some((row) => text.includes(`from "../${row}/`));
			});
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
