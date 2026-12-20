// Checks the repository's own setup, so decisions written in AGENTS.md and CONTRIBUTING.md can't
// drift. Runs as part of `pnpm lint`.

import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { parse } from "yaml";

import {
	checkBannedWords,
	checkCommentLength,
	checkEffectComments,
	mergeBase,
} from "./comments.ts";
import { lowered, readCoverageBaseline } from "./coverage-baseline.ts";
import { checkDeadExports } from "./dead-exports.ts";
import { checkDocComments } from "./doc-comments.ts";
import { checkDocsReferences } from "./docs-references.ts";
import { readLabels } from "./labels.ts";
import { checkMissingGlobals } from "./missing-globals.ts";
import { checkPrimitivesConcepts } from "./primitives-concepts.ts";
import { checkPrimitivesLayout } from "./primitives-layout.ts";
import { checkPrimitivesMirror } from "./primitives-mirror.ts";
import { checkPrimitivesNames } from "./primitives-names.ts";
import { checkPrimitivesPackages } from "./primitives-packages.ts";
import { checkPrimitivesTests } from "./primitives-tests.ts";
import { checkPrimitivesTracking } from "./primitives-tracking.ts";
import { checkReadableCode } from "./readable-code.ts";
import { checkRenovate } from "./renovate.ts";
import { checkSharedPackages } from "./shared-packages.ts";
import { checkStylingHooks } from "./styling-hooks.ts";
import { listIsCurrent, scanRepository } from "./workarounds.ts";
import { checkWorkflows } from "./workflows.ts";

const problems: string[] = [];
// `.cache`: a package's downloads and builds, such as the PrimJS source @sohedra/lynx-polyfill's suites build.
const IGNORED_DIRS = new Set([".git", "node_modules", ".svelte-kit", "dist", "coverage", ".cache"]);
// Agent worktrees are other checkouts of this repository, checked in their own run.
const IGNORED_PATHS = new Set([join(".claude", "worktrees")]);

/**
 * Every file under `dir`, as paths relative to the repository root with `/` between folders on every
 * system, skipping build and VCS folders.
 */
function walk(dir: string): string[] {
	if (!existsSync(dir)) {
		return [];
	}
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (IGNORED_DIRS.has(entry.name) || IGNORED_PATHS.has(path)) {
			continue;
		}
		if (entry.isDirectory()) {
			files.push(...walk(path));
		} else {
			// Windows' `relative()` separates folders with `\`, which no name in the repository holds.
			files.push(relative(".", path).replaceAll("\\", "/"));
		}
	}
	return files;
}

const allFiles = walk(".");

// 1. Labels: a valid labels file, and forms that only use labels from it.
let labelNames = new Set<string>();
try {
	const labels = readLabels();
	labelNames = new Set(labels.map((label) => label.name));
	if (labelNames.size !== labels.length) {
		problems.push(".github/labels.yml lists a label twice.");
	}
	for (const label of labels) {
		if (!/^[0-9a-f]{6}$/i.test(label.color)) {
			problems.push(
				`.github/labels.yml: "${label.name}" needs a six-digit hex color, without "#".`,
			);
		}
		if (label.description.length > 100) {
			problems.push(
				`.github/labels.yml: shorten the description of "${label.name}" to 100 characters.`,
			);
		}
	}
} catch (error) {
	problems.push((error as Error).message);
}
const forms = allFiles.filter((file) =>
	/^\.github\/(ISSUE_TEMPLATE|DISCUSSION_TEMPLATE)\/.+\.ya?ml$/.test(file),
);
for (const form of forms) {
	const data = parse(readFileSync(form, "utf8")) as { labels?: string[] | string } | null;
	const used = typeof data?.labels === "string" ? data.labels.split(",") : (data?.labels ?? []);
	for (const label of used.map((name) => name.trim())) {
		if (!labelNames.has(label)) {
			problems.push(
				`${form} adds the label "${label}", which isn't in .github/labels.yml. GitHub would drop it silently.`,
			);
		}
	}
}

// 2. Agent instructions live in AGENTS.md files, each within its length budget. The root CLAUDE.md
// only imports the root AGENTS.md, so Claude Code reads the same file as every other harness.
for (const file of allFiles) {
	const name = file.split("/").pop();
	const isImport = file === "CLAUDE.md" && readFileSync(file, "utf8") === "@AGENTS.md\n";
	if ((name === "CLAUDE.md" && !isImport) || name === "CLAUDE.local.md") {
		problems.push(
			`${file}: remove it. Agent instructions go in AGENTS.md; the root CLAUDE.md holds only "@AGENTS.md".`,
		);
	}
	if (name === "AGENTS.md") {
		const text = readFileSync(file, "utf8");
		const lines = text.split("\n").length - 1;
		const bytes = Buffer.byteLength(text);
		const root = file === "AGENTS.md";
		const maxLines = root ? 90 : 40;
		const maxBytes = root ? 5120 : 3072;
		if (lines > maxLines || bytes > maxBytes) {
			problems.push(
				`${file} has ${lines} lines and ${bytes} bytes; keep it within ${maxLines} lines and ${maxBytes} bytes. Move procedures into a skill.`,
			);
		}
	}
}

// 3. Hidden Unicode in agent files, which can steer an agent without showing in a diff.
const HIDDEN = /[​-‏‪-‮⁦-⁩\u{E0000}-\u{E007F}]/u;
const agentFiles = allFiles.filter(
	(file) =>
		file.endsWith("AGENTS.md") || file.startsWith(".agents/") || file.startsWith(".claude/"),
);
for (const file of agentFiles) {
	let text: string;
	try {
		text = readFileSync(file, "utf8");
	} catch {
		// A folder, or a file removed since it was listed: nothing to read.
		continue;
	}
	if (HIDDEN.test(text)) {
		problems.push(
			`${file} contains hidden Unicode characters (zero-width, bidirectional or tag). Remove them.`,
		);
	}
}

// 4. Committed Claude Code settings: nothing that runs code or widens permissions.
if (existsSync(".claude/settings.json")) {
	const settings = JSON.parse(readFileSync(".claude/settings.json", "utf8")) as {
		hooks?: unknown;
		env?: unknown;
		apiKeyHelper?: unknown;
		permissions?: { allow?: unknown; defaultMode?: unknown };
	};
	const forbidden = [
		["hooks", settings.hooks],
		["env", settings.env],
		["apiKeyHelper", settings.apiKeyHelper],
		["permissions.allow", settings.permissions?.allow],
		["permissions.defaultMode", settings.permissions?.defaultMode],
	] as const;
	for (const [key, value] of forbidden) {
		if (value !== undefined) {
			problems.push(
				`.claude/settings.json sets "${key}". Remove it: committed settings must not run code or widen permissions.`,
			);
		}
	}
}

// 5. Skills: each one in .agents/skills/, linked from .claude/skills/.
const skills = existsSync(".agents/skills")
	? readdirSync(".agents/skills", { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => entry.name)
	: [];
for (const skill of skills) {
	if (!existsSync(join(".agents/skills", skill, "SKILL.md"))) {
		problems.push(`.agents/skills/${skill} has no SKILL.md.`);
	}
	const link = join(".claude/skills", skill);
	const target = join("../../.agents/skills", skill);
	if (!existsSync(link) || !lstatSync(link).isSymbolicLink() || readlinkSync(link) !== target) {
		problems.push(`Link the skill for Claude Code: ln -s ${target} ${link}`);
	}
}
if (existsSync(".claude/skills")) {
	for (const entry of readdirSync(".claude/skills")) {
		if (!skills.includes(entry)) {
			problems.push(
				`.claude/skills/${entry} isn't a link to .agents/skills/. Put the skill in .agents/skills/ and link it.`,
			);
		}
	}
}

// 5b. Experts: each in .agents/experts/<name>/ with its three files, and a Claude Code subagent in
// .claude/agents/<name>-expert.md that only points at it.
const experts = existsSync(".agents/experts")
	? readdirSync(".agents/experts", { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => entry.name)
	: [];
for (const expert of experts) {
	for (const part of ["expert.md", "knowledge.md", "decisions.md"]) {
		if (!existsSync(join(".agents/experts", expert, part))) {
			problems.push(`.agents/experts/${expert} has no ${part}.`);
		}
	}
	const wrapper = join(".claude/agents", `${expert}-expert.md`);
	const pointer = `Read \`.agents/experts/${expert}/expert.md\` and follow it.`;
	if (!existsSync(wrapper) || !readFileSync(wrapper, "utf8").includes(pointer)) {
		problems.push(`${wrapper}: add the subagent, whose body is "${pointer}"`);
	}
}
if (existsSync(".claude/agents")) {
	for (const entry of readdirSync(".claude/agents")) {
		const expert = /^(.+)-expert\.md$/.exec(entry)?.[1];
		if (expert === undefined || !experts.includes(expert)) {
			problems.push(
				`.claude/agents/${entry} isn't an expert's subagent. Put the expert in .agents/experts/ and point to it.`,
			);
		}
	}
}

// 6. Packages: each has its own tsconfig.json, and the root has none.
if (existsSync("tsconfig.json")) {
	problems.push("Remove the root tsconfig.json: each package has its own.");
}
const workspace = parse(readFileSync("pnpm-workspace.yaml", "utf8")) as { packages?: string[] };
for (const pattern of workspace.packages ?? []) {
	const dirs = pattern.endsWith("/*")
		? existsSync(pattern.slice(0, -2))
			? readdirSync(pattern.slice(0, -2), { withFileTypes: true })
					.filter((entry) => entry.isDirectory())
					.map((entry) => join(pattern.slice(0, -2), entry.name))
			: []
		: existsSync(pattern)
			? [pattern]
			: [];
	for (const dir of dirs) {
		if (existsSync(join(dir, "package.json")) && !existsSync(join(dir, "tsconfig.json"))) {
			problems.push(`${dir} has no tsconfig.json. Every package has its own.`);
		}
	}
}

// 7. A package that runs on more than one platform never imports a binding.
problems.push(...checkSharedPackages("."));

// 8. Workaround tags are complete, and the committed list, if there is one, matches them.
const workaroundTags = scanRepository(".");
problems.push(...workaroundTags.problems);
if (workaroundTags.problems.length === 0 && !listIsCurrent(".", workaroundTags.workarounds)) {
	problems.push("docs/workarounds.md is out of date. Run: node scripts/workarounds.ts --write");
}

// 9. Recorded coverage is valid, and never lower than on main (when main is known here).
for (const file of allFiles.filter((name) => name.endsWith("/tests/coverage-baseline.json"))) {
	const folder = file.slice(0, -"/tests/coverage-baseline.json".length);
	try {
		const current = readCoverageBaseline(folder);
		let before: string | undefined;
		try {
			before = execFileSync("git", ["show", `origin/main:${file}`], {
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"],
			});
		} catch {
			// No origin/main in this clone, or the file is new: nothing to compare with.
		}
		const lower =
			// Boundary: JSON has no type; it is the same shape as `current`.
			before === undefined ? [] : lowered(current, JSON.parse(before) as typeof current);
		if (lower.length > 0) {
			problems.push(
				`${file} lowers ${lower.join(", ")}. Recorded coverage only goes up: add tests instead.`,
			);
		}
	} catch (error) {
		// Boundary: a thrown value is `unknown`; these are `Error`s from the readers.
		problems.push((error as Error).message);
	}
}

// 10. A package's lint config extends the root's: oxlint gives a nested config none of the root's
// rules unless it says so.
for (const file of allFiles.filter(
	(name) => name.endsWith(".oxlintrc.jsonc") && name !== ".oxlintrc.jsonc",
)) {
	const list = /"extends"\s*:\s*\[([^\]]*)\]/.exec(readFileSync(file, "utf8"))?.[1] ?? "";
	const extended = [...list.matchAll(/"([^"]+)"/g)].map((match) =>
		relative(".", join(dirname(file), match[1]!)),
	);
	if (!extended.includes(".oxlintrc.jsonc")) {
		problems.push(
			`${file} doesn't extend the root's lint config. Add "extends": ["${relative(dirname(file), ".oxlintrc.jsonc")}"].`,
		);
	}
}

// 11. Workflows keep AGENTS.md's rules, and CI runs every Node.js line a package claims.
problems.push(...checkWorkflows("."));

// 12. Renovate keeps every peer of each binding on the Dependency Dashboard.
problems.push(...checkRenovate("."));

// 13. The binding's missing-global hints name what @sohedra/lynx-polyfill's entries install.
problems.push(...checkMissingGlobals("."));

// 14. The primitives' layout: folders, file names after their main export, one class per file,
// index lines, `.svelte.ts` for runes, the numbered sections of parts and stores, and the layers
// each unit imports from.
problems.push(...checkPrimitivesLayout("."));

// 15. Each primitive component has its kinds of tests, named by the scheme, or a listed exemption.
problems.push(...checkPrimitivesTests("."));

// 16. The primitives' names keep to the word list.
problems.push(...checkPrimitivesNames("."));

// 17. Every data attribute and CSS variable the primitives write is named once, in its constant.
problems.push(...checkStylingHooks("."));

// 18. Comments in the primitives: one above every effect, no banned words, doc comments on exports
// and public fields, and new comments three lines at most (against origin/main, when known here).
problems.push(...checkEffectComments("."), ...checkBannedWords("."), ...checkDocComments("."));
const base = mergeBase(".");
if (base !== undefined) {
	problems.push(...checkCommentLength(".", base));
}

// 19. No exported value in the primitives goes unused.
problems.push(...checkDeadExports("."));

// 20. The primitives do each rule's job its one way, where a script can see it.
problems.push(...checkPrimitivesConcepts("."), ...checkPrimitivesTracking("."));

// 21. Every file, script and command the agent instructions, internals docs and skills name
// exists.
problems.push(...checkDocsReferences("."));

// 22. The primitives packages keep the package standard, and the component matrix is current.
problems.push(...checkPrimitivesPackages("."));

// 23. The platform packages mirror each other: the same file names, platform-only files listed.
problems.push(...checkPrimitivesMirror("."));

// 24. The packages that opt in keep to the readable-code rules oxlint can't see.
problems.push(...checkReadableCode("."));

if (problems.length > 0) {
	console.error(["Repository check failed:", ...problems].join("\n- "));
	process.exit(1);
}
console.log("Repository check passed.");
