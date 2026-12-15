// The primitives packages keep one layout (contributing/architecture.md § Folders and files): `src/`
// holds `components/<name>/` and `foundation/<unit>/`, both flat; every file starts with its folder's
// name and is named after the idea of its main export; one class per file; types only in the
// folder's `-types.ts` (a component's `-parts.ts` namespace aside); each folder has an
// `index.ts` whose first line says what it is for; `.svelte.ts` exactly when a file uses runes;
// parts and stores keep their numbered sections; a unit imports only units in lower layers, read
// from the unit map's Layer column.
//
//   node scripts/primitives-layout.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

import { codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PLATFORM_PACKAGES } from "./platforms.ts";

/** The packages that follow the layout. A package that doesn't exist yet is skipped. */
export const PRIMITIVES: readonly string[] = ["primitives-core", ...PLATFORM_PACKAGES];
const BUCKETS = ["components", "foundation"];
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE = /^(?<base>[a-z0-9]+(?:-[a-z0-9]+)*)(?<ext>\.svelte\.ts|\.svelte|\.ts)$/;
const RUNE = /\$(?:state|derived|effect|props|bindable|inspect|host)\b(?:\.\w+)?\s*\(/;
const MAP_FILE = "contributing/architecture.md";
const PART_SECTIONS = ["Props", "Store and context", "Shared behaviours", "Own wiring"];
const STORE_SECTIONS = ["Inputs", "Owned objects", "State", "Intents", "Lifetime"];
const SECTION = /^\s*\/\/ (\d+)\. ([^.`:]+?)(?:[.:].*)?$/;
const CLASS = /^(?:export\s+)?(?:abstract\s+)?class\s+([A-Z]\w*)/gm;
// A type declared outside its folder's `-types.ts` (re-exports like `export type { X }` are fine).
const TYPE_DECLARATION = /^(?:export\s+)?(?:declare\s+)?(?:interface|type)\s+([A-Za-z_$][\w$]*)/m;
const NAMED_EXPORT = /^export\s+(?:async\s+)?(?:function\s+|const\s+)((?:use|attach)[A-Z]\w*)/gm;

/**
 * Exported names that don't carry their file's idea words, keyed `<file>#<name>`, and files the
 * other rules leave alone, keyed `<file>#<rule>`. Each says why, or "todo:" for a violation to fix.
 */
const EXEMPTIONS: Record<string, string> = {
	"packages/primitives-web/src/foundation/button/button-semantics.ts#useButton":
		"The pressable-part wiring is named for the element it makes, a button; the file for what it holds, button semantics.",
	"packages/primitives-lynx/src/foundation/button/button-semantics.ts#useButton":
		"The pressable-part wiring is named for the element it makes, a button; the file for what it holds, button semantics.",
	"packages/primitives-opentui/src/foundation/button/button-semantics.ts#useButton":
		"The pressable-part wiring is named for the element it makes, a button; the file for what it holds, button semantics.",
	"packages/primitives-web/src/foundation/kernel/kernel-claim.svelte.ts#useClaimedId":
		"A claim's second side: `attachClaim` makes the claim and `useClaimedId` hands out the claimed id, one idea in one file.",
	"packages/primitives-web/src/foundation/kernel/kernel-claim.svelte.ts#attachRenderedId":
		"What a part whose id another element names claims: the id its element renders with, read while it is in the document as `attachClaim` holds a claim; one idea in one file.",
	"packages/primitives-core/src/foundation/presence/presence.svelte.ts#prefix":
		"A unit's namesake block: `Presence`, a plain noun as plain blocks are, in the file named after its unit.",
};

/** What breaks the layout in the primitives packages of `root`. */
export function checkPrimitivesLayout(root: string): string[] {
	const findings: Finding[] = [];
	const mapped = unitsInUnitMap(root);
	for (const name of PRIMITIVES) {
		const src = join(root, "packages", name, "src");
		if (!existsSync(src)) continue;
		const at = `packages/${name}/src`;
		for (const entry of readdirSync(src, { withFileTypes: true })) {
			const isEntry = entry.isFile() && entry.name === "index.ts";
			if (isEntry || (entry.isDirectory() && BUCKETS.includes(entry.name))) continue;
			findings.push({
				key: `${at}/${entry.name}`,
				message: `${at}/${entry.name}: src/ holds only components/, foundation/ and the package entry index.ts.`,
			});
		}
		for (const bucket of BUCKETS) {
			const dir = join(src, bucket);
			if (!existsSync(dir)) continue;
			for (const folder of readdirSync(dir, { withFileTypes: true })) {
				const where = `${at}/${bucket}/${folder.name}`;
				if (!folder.isDirectory()) {
					findings.push({
						key: where,
						message: `${where}: put it in a ${bucket === "components" ? "component" : "unit"} folder.`,
					});
					continue;
				}
				if (!KEBAB.test(folder.name)) {
					findings.push({ key: where, message: `${where}: name the folder in kebab-case.` });
				}
				if (bucket === "foundation" && mapped !== undefined && !mapped.has(folder.name)) {
					findings.push({
						key: where,
						message: `${where}: add the unit's row to the unit map in ${MAP_FILE} in the same change.`,
					});
				}
				findings.push(...checkFolder(join(dir, folder.name), where, folder.name, bucket, name));
				if (bucket === "foundation" && mapped !== undefined) {
					findings.push(...checkLayers(join(dir, folder.name), where, folder.name, mapped));
				}
			}
		}
	}
	findings.push(...checkRulesRunes(root));
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-layout.ts");
}

function checkFolder(
	dir: string,
	where: string,
	folder: string,
	bucket: string,
	pkg: string,
): Finding[] {
	const findings: Finding[] = [];
	const entries = readdirSync(dir, { withFileTypes: true });
	if (!entries.some((entry) => entry.name === "index.ts")) {
		findings.push({
			key: where,
			message: `${where} has no index.ts. Each folder's index.ts is its face to other folders.`,
		});
	}
	for (const entry of entries) {
		const file = `${where}/${entry.name}`;
		const report = (message: string, rule: string): void => {
			findings.push({ key: `${file}#${rule}`, message: `${file}${message}` });
		};
		if (entry.isDirectory()) {
			report(`: folders stay flat. Move its files up, named ${folder}-<idea>.`, "flat");
			continue;
		}
		const text = readFileSync(join(dir, entry.name), "utf8");
		if (entry.name === "index.ts") {
			if (!/^\/\/ \S/.test(text)) {
				report(": start with a line comment that says what the folder is for.", "index-line");
			}
			continue;
		}
		const match = FILE.exec(entry.name);
		if (match?.groups === undefined) {
			report(": name it <folder>-<idea> in kebab-case, ending .ts, .svelte.ts or .svelte.", "name");
			continue;
		}
		const { base, ext } = match.groups as { base: string; ext: string };
		const single = bucket === "components" && ext === ".svelte" && base === folder;
		if (!single && !base.startsWith(`${folder}-`)) {
			report(`: start the name with the folder's: ${folder}-<idea>${ext}.`, "prefix");
		}
		const code = codeText(text, entry.name, { strings: true }).code;
		const uses = ext !== ".svelte" && RUNE.test(code);
		if (ext === ".svelte.ts" && !uses) report(" uses no runes: rename it to .ts.", "runes");
		if (ext === ".ts" && uses) report(" uses runes: rename it to .svelte.ts.", "runes");
		if (ext === ".svelte") {
			for (const message of checkPart(text, bucket === "components")) report(message, "part");
			continue;
		}
		const declared = /-(types|parts)$/.test(base) ? null : TYPE_DECLARATION.exec(code);
		if (declared !== null) {
			report(`: ${declared[1]} is a type. Declare it in ${folder}-types.ts.`, "type");
		}
		const ideaWords = base.startsWith(`${folder}-`) ? base.slice(folder.length + 1).split("-") : [];
		const classes = [...code.matchAll(CLASS)].map((found) => found[1]!);
		for (const name of classes.filter(
			(name) => name.endsWith("Store") && !base.endsWith("-store"),
		)) {
			report(`: ${name} is a store: name its file ${folder}-<idea>-store.`, "store-file");
		}
		if (classes.length > 1) {
			report(
				` holds ${classes.length} classes (${classes.join(", ")}): one class per file.`,
				"classes",
			);
		}
		for (const name of [
			...classes,
			...[...code.matchAll(NAMED_EXPORT)].map((found) => found[1]!),
		]) {
			if (!carriesIdea(name, ideaWords)) {
				report(
					`: ${name} doesn't name the file's idea (${ideaWords.join(" ")}). Rename it or the file, so each leads to the other.`,
					name,
				);
			}
		}
		if (pkg === "primitives-core" && classes.some((name) => name.endsWith("Store"))) {
			for (const message of checkStore(text)) report(message, "sections");
		}
	}
	return findings;
}

/**
 * Whether a class or wiring's name holds every idea word of its file, a plural matching too, in
 * any case: an acronym (`CSPSettings`) is one word.
 */
function carriesIdea(name: string, ideaWords: string[]): boolean {
	const words = name
		.replace(/^(?:use|attach)(?=[A-Z])/, "")
		.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/)
		.map((word) => word.toLowerCase());
	return ideaWords.every((idea) =>
		words.some((word) => word === idea || `${word}s` === idea || word === `${idea}s`),
	);
}

/**
 * A part's script keeps its numbered sections in order: Props, Store and context, Shared
 * behaviours, Own wiring. A section with nothing in it is left out. A component's part also
 * starts with its `@component` doc comment and always has Props; a shared part in a job has them
 * when it has sections at all.
 */
function checkPart(text: string, isComponent: boolean): string[] {
	const problems: string[] = [];
	if (isComponent && !/^<!--\s*\n?\s*@component\b/.test(text)) {
		problems.push(": start with the part's <!-- @component --> doc comment.");
	}
	const script = /<script\b(?![^>]*\bmodule\b)[^>]*>([\s\S]*?)<\/script>/.exec(text);
	const offset = script === null ? 0 : text.slice(0, script.index).split("\n").length - 1;
	const sections = sectionsOf(script?.[1] ?? "", offset);
	if (isComponent && sections[0]?.number !== 1) {
		problems.push(': the script starts with "// 1. Props".');
	}
	problems.push(...checkSections(sections, PART_SECTIONS));
	return problems;
}

/** A store class keeps its five numbered sections in order. */
function checkStore(text: string): string[] {
	const sections = sectionsOf(text, 0);
	if (sections.length === 0) {
		return [
			`: a store keeps the numbered sections ${STORE_SECTIONS.map((name, index) => `"// ${index + 1}. ${name}"`).join(", ")}.`,
		];
	}
	return checkSections(sections, STORE_SECTIONS);
}

function checkSections(
	sections: { number: number; name: string; line: number }[],
	names: string[],
): string[] {
	const problems: string[] = [];
	let last = 0;
	for (const { number, name, line } of sections) {
		if (names[number - 1] !== name) {
			problems.push(
				`:${line} has "// ${number}. ${name}"; the sections are ${names.map((each, index) => `${index + 1}. ${each}`).join(", ")}.`,
			);
		}
		if (number <= last) {
			problems.push(`:${line}: section ${number} comes after section ${last}. Keep them in order.`);
		}
		last = number;
	}
	return problems;
}

function sectionsOf(
	text: string,
	offset: number,
): { number: number; name: string; line: number }[] {
	return text.split("\n").flatMap((line, index) => {
		const match = SECTION.exec(line);
		return match === null
			? []
			: [{ number: Number(match[1]), name: match[2]!.trim(), line: offset + index + 1 }];
	});
}

/**
 * Each unit of the unit map with its layer, from its first two columns, or undefined when the file
 * isn't there.
 */
function unitsInUnitMap(root: string): Map<string, number> | undefined {
	const path = join(root, MAP_FILE);
	if (!existsSync(path)) return undefined;
	const section =
		/^### Unit map$([\s\S]*?)(?=^#{1,3} )/m.exec(readFileSync(path, "utf8"))?.[1] ?? "";
	return new Map(
		[...section.matchAll(/^\| `([a-z0-9-]+)`\s+\|\s*(\d+)\s*\|/gm)].map((match) => [
			match[1]!,
			Number(match[2]),
		]),
	);
}

/** A unit named by an import: another unit of this package, or of core's foundation. */
const UNIT_IMPORT =
	/\bfrom\s+["'](?:\.\.\/([a-z0-9-]+)\/|@sohedra\/primitives-core\/foundation\/([a-z0-9-]+))/g;

/**
 * A unit imports only units in lower layers, types included (architecture.md § Units). Keyed
 * `<unit folder>-><unit>`, one finding per unit it imports wrongly.
 */
function checkLayers(
	dir: string,
	where: string,
	unit: string,
	layers: Map<string, number>,
): Finding[] {
	const layer = layers.get(unit);
	if (layer === undefined) return [];
	const wrong = new Map<string, string[]>();
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isFile()) continue;
		for (const match of readFileSync(join(dir, entry.name), "utf8").matchAll(UNIT_IMPORT)) {
			const other = match[1] ?? match[2]!;
			const otherLayer = layers.get(other);
			if (other === unit || otherLayer === undefined || otherLayer < layer) continue;
			wrong.set(other, [...new Set([...(wrong.get(other) ?? []), entry.name])]);
		}
	}
	return [...wrong].map(([other, files]) => ({
		key: `${where}->${other}`,
		message: `${where} (layer ${layer}) imports ${other} (layer ${layers.get(other)}) in ${files.join(", ")}. A unit imports only lower layers: move what it needs down, or declare a view of what it reads, which the other unit satisfies (contributing/architecture.md § Deps).`,
	}));
}

/** A value import (`import type` and inline-type-only imports are erased), with its specifier. */
const VALUE_IMPORT = /\b(?:import|export)\s+(type\s+)?(?:([^;]*?)\s*from\s*)?["']([^"'\n]+)["']/g;

/** The specifiers a module imports values from. */
function valueImports(text: string, file: string): string[] {
	const code = codeText(text, file).code;
	return [...code.matchAll(VALUE_IMPORT)].flatMap(([whole, typeWord, clause = "", spec]) => {
		if (typeWord !== undefined || (whole.startsWith("export") && clause === "")) return [];
		const items = /^\{([\s\S]*)\}$/
			.exec(clause.trim())?.[1]
			?.split(",")
			.map((item) => item.trim())
			.filter(Boolean);
		return items !== undefined &&
			items.length > 0 &&
			items.every((item) => item.startsWith("type "))
			? []
			: [spec!];
	});
}

/**
 * A rules file in core reaches no runes, because Lynx's main thread loads it (MUST): following its
 * value imports, it reaches no `.svelte.ts` file and nothing of `svelte`. Keyed `<file>#runes`.
 */
function checkRulesRunes(root: string): Finding[] {
	const src = join(root, "packages/primitives-core/src");
	if (!existsSync(src)) return [];
	const rulesFiles = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((path) =>
		path.endsWith("-rules.ts"),
	);
	const findings: Finding[] = [];
	for (const rules of rulesFiles) {
		const seen = new Set<string>([rules]);
		const queue: string[][] = [[rules]];
		let reached: string[] | undefined;
		while (queue.length > 0 && reached === undefined) {
			const chain = queue.shift()!;
			const at = chain.at(-1)!;
			for (const spec of valueImports(readFileSync(join(src, at), "utf8"), at)) {
				if (spec === "svelte" || spec.startsWith("svelte/")) {
					reached = [...chain, spec];
					break;
				}
				if (!spec.startsWith(".")) continue;
				const target = normalize(join(dirname(at), spec)).replace(/\.js$/, ".ts");
				if (target.endsWith(".svelte.ts") || target.endsWith(".svelte")) {
					reached = [...chain, target];
					break;
				}
				if (seen.has(target) || !existsSync(join(src, target))) continue;
				seen.add(target);
				queue.push([...chain, target]);
			}
		}
		if (reached) {
			const file = `packages/primitives-core/src/${rules}`;
			findings.push({
				key: `${file}#runes`,
				message: `${file} reaches runes through ${reached.slice(1).join(" → ")}. A rules file reaches no runes, because Lynx's main thread loads it: import the pure file by name, not its unit's index.js (contributing/architecture.md § Unit anatomy).`,
			});
		}
	}
	return findings;
}

if (import.meta.main) {
	const problems = checkPrimitivesLayout(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
