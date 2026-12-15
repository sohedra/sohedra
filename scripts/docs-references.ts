// What the agent instructions, the internals docs and the skills point at must exist: a link's
// file, a path in backticks, a `node scripts/<check>.ts` and a `pnpm <script>`. Renaming a file or
// a script then fails `pnpm lint` until every page that names it follows.
//
//   node scripts/docs-references.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";

import { type Finding, unexempted } from "./exemptions.ts";

/** Pnpm's own commands, which a page may name without a script of that name. */
const PNPM_COMMANDS = new Set([
	"add",
	"build",
	"changeset",
	"dlx",
	"exec",
	"i",
	"install",
	"pack",
	"publish",
	"remove",
	"run",
	"test",
	"update",
	"why",
]);

/** A path in backticks: one of the repository's top folders or files, with no placeholder. */
const PATH =
	/`((?:\.agents|\.claude|\.github|contributing|docs|modules|packages|playgrounds|scripts|primitives-[a-z]+)\/[^`\s<>*…{}]+)`/g;

const LINK = /\]\(([^)\s#]+)(?:#[^)]*)?\)/g;
const NODE_SCRIPT = /\bnode (scripts\/[\w-]+\.ts)\b/g;
const PNPM_SCRIPT = /`pnpm ([a-z][\w:-]*)/g;

/**
 * Exemptions keyed `<page>#<reference>`: a reference that names something on purpose before it
 * exists. Each says why, or "todo:" for a reference to fix.
 */
const EXEMPTIONS: Record<string, string> = {};

/** A package's pages for contributors, checked where they exist. */
const PACKAGE_PAGES = ["AGENTS.md", "ARCHITECTURE.md", "GLOSSARY.md"];

/** The pages every checkout has; one that is missing fails the check. */
const REQUIRED_PAGES = ["AGENTS.md", "CONTRIBUTING.md", ".agents"];

/** The pages whose references are checked, relative to `root`. */
function pages(root: string): string[] {
	const found = ["AGENTS.md", "CONTRIBUTING.md"];
	for (const entry of readdirSync(join(root, ".agents"), {
		recursive: true,
		withFileTypes: true,
	})) {
		if (entry.isFile() && entry.name.endsWith(".md")) {
			found.push(relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"));
		}
	}
	for (const folder of ["packages", "modules"]) {
		const dir = join(root, folder);
		if (!existsSync(dir)) continue;
		for (const name of readdirSync(dir)) {
			for (const page of PACKAGE_PAGES) found.push(`${folder}/${name}/${page}`);
		}
	}
	return found.filter((page) => existsSync(join(root, page)));
}

/** Whether `path`, as written on a page, names a file or folder that exists. */
function exists(root: string, page: string, path: string): boolean {
	const clean = path.replace(/[.,:;)]+$/, "").replace(/\/$/, "");
	const candidates = [
		join(root, clean),
		join(root, "packages", clean),
		join(root, dirname(page), clean),
	];
	return candidates.some((candidate) => existsSync(normalize(candidate)));
}

/** Every reference on the pages of `root` that names nothing. */
export function checkDocsReferences(root: string): string[] {
	const scripts = new Set(
		Object.keys(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts ?? {}),
	);
	const findings: Finding[] = [];
	const absent = REQUIRED_PAGES.filter((page) => !existsSync(join(root, page)));
	for (const page of absent) {
		findings.push({
			key: page,
			message: `${page} is missing, so its references can't be checked.`,
		});
	}
	if (absent.length > 0) return unexempted(findings, EXEMPTIONS, "scripts/docs-references.ts");
	for (const page of pages(root)) {
		const text = readFileSync(join(root, page), "utf8");
		const missing = (reference: string, what: string): void => {
			findings.push({
				key: `${page}#${reference}`,
				message: `${page}: ${what} \`${reference}\` doesn't exist. Point it at what is there now, or remove it.`,
			});
		};
		for (const [, link] of text.matchAll(LINK)) {
			if (/^[a-z]+:/.test(link!)) continue;
			if (!existsSync(normalize(join(root, dirname(page), link!)))) missing(link!, "the link");
		}
		for (const [, path] of text.matchAll(PATH)) {
			if (!exists(root, page, path!)) missing(path!, "the path");
		}
		for (const [, script] of text.matchAll(NODE_SCRIPT)) {
			if (!existsSync(join(root, script!))) missing(script!, "the script");
		}
		for (const [, name] of text.matchAll(PNPM_SCRIPT)) {
			if (!scripts.has(name!) && !PNPM_COMMANDS.has(name!)) missing(`pnpm ${name}`, "the command");
		}
	}
	return unexempted(findings, EXEMPTIONS, "scripts/docs-references.ts");
}

if (import.meta.main) {
	const problems = checkDocsReferences(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
