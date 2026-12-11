// The primitives packages keep one package standard (contributing/architecture.md § The package
// standard): the same files around `src/` and `tests/`, the same manifest fields, scripts and export
// conditions, a Svelte peer core's range holds, a place in the repository's lists, and the component
// matrix up to date. A platform's own need is a
// listed exemption with its reason.
//
//   node scripts/primitives-packages.ts           Check.
//   node scripts/primitives-packages.ts --write   Rewrite the component matrix in architecture.md.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { type Finding, unexempted } from "./exemptions.ts";
import { EXPERTS, isShared } from "./expert-scope.ts";
import { PLATFORMS, type PlatformName } from "./platforms.ts";
import { PRIMITIVES } from "./primitives-layout.ts";

const ROOT_FILES = [
	"AGENTS.md",
	"README.md",
	"LICENSE",
	"NOTICE.txt",
	".gitignore",
	".oxlintrc.jsonc",
	"package.json",
	"tsconfig.json",
	"vitest.config.ts",
];
/** Files the standard leaves out, which a package keeps only through its exemption. */
const UNLISTED_FILES = ["tsconfig.tests.json", "vite.config.ts"];
const FOLDERS = [
	"src/components",
	"src/foundation",
	"tests/components",
	"tests/foundation",
	"tests/kit",
];
const FIELDS = [
	"name",
	"version",
	"private",
	"description",
	"keywords",
	"homepage",
	"bugs",
	"license",
	"repository",
	"files",
	"type",
	"sideEffects",
	"exports",
	"publishConfig",
	"scripts",
	"dependencies",
	"devDependencies",
	"peerDependencies",
	"sohedra",
];
const SCRIPTS = ["dev", "build", "prepack", "check", "test", "test:async"];
/** The scripts every package runs the same way. */
const SAME_SCRIPTS: Record<string, string> = {
	dev: "svelte-package -i src --watch",
	build: "pnpm run prepack",
	prepack: "svelte-package -i src && publint",
};
/** An export's conditions, in this order: `worker` is Lynx's main thread, only where Lynx runs it. */
const CONDITIONS = ["types", "worker", "svelte", "default"];
const REQUIRED_CONDITIONS = ["types", "svelte", "default"];
const RENOVATE = ".github/renovate.json";
const MATRIX_FILE = "contributing/architecture.md";
const MATRIX_START =
	"<!-- component-matrix:start (node scripts/primitives-packages.ts --write) -->";
const MATRIX_END = "<!-- component-matrix:end -->";

/** Each case the standard leaves to a platform, keyed `<package folder>#<rule>`, with its reason. */
const EXEMPTIONS: Record<string, string> = {
	"packages/primitives-core#file:tsconfig.tests.json":
		"Core's src compiles without the DOM library at ES2019, Lynx's level; its tests name a few DOM types for fake events, so they are checked apart.",
	"packages/primitives-lynx#file:tsconfig.tests.json":
		"Lynx's src compiles without the DOM library; its tests run on the engine fake, whose elements are the DOM's, so they are checked apart.",
	"packages/primitives-web#field:imports":
		"`#lib` lets the export tests import the package's own entry as its users do.",
	"packages/primitives-web#script:test:webkit":
		"The web runs its browser tests in WebKit too, apart from the Chromium run `test` makes.",
	"packages/primitives-web#script:test:webkit:async":
		"The WebKit run in Svelte's async mode, as `test:async` is for Chromium.",
	"packages/primitives-opentui#folder:src/components":
		"No component yet: the package holds the terminal's key map until the components come with the OpenTUI host.",
	"packages/primitives-opentui#folder:tests/components": "No component yet, so no component tests.",
	"packages/primitives-opentui#field:engines":
		"Its tests load OpenTUI's parser, native code through Node's FFI, which needs Node.js 26.4 or later.",
};

interface Manifest {
	readonly [field: string]: unknown;
	readonly name?: string;
	readonly private?: boolean;
	readonly scripts?: Record<string, string>;
	readonly exports?: Record<string, unknown>;
	readonly publishConfig?: { readonly exports?: Record<string, unknown> };
	readonly peerDependencies?: Record<string, string>;
	readonly sohedra?: { readonly runsOn?: readonly string[] };
}

type Add = (rule: string, message: string) => void;

/** What breaks the package standard in the primitives packages of `root`. */
export function checkPrimitivesPackages(root: string): string[] {
	const findings: Finding[] = [];
	const present = PRIMITIVES.filter((folder) =>
		existsSync(join(root, "packages", folder, "package.json")),
	);
	const coreRange = readManifest(root, "primitives-core").peerDependencies?.svelte;
	for (const folder of present) {
		const dir = join(root, "packages", folder);
		const at = `packages/${folder}`;
		const add: Add = (rule, message) =>
			findings.push({ key: `${at}#${rule}`, message: `${at}: ${message}` });
		checkFiles(dir, add);
		const manifest = readManifest(root, folder);
		checkManifest(folder, manifest, add);
		checkExports(dir, manifest, add);
		checkSveltePeer(folder, manifest, coreRange, add);
		checkLists(folder, add);
	}
	const add: Add = (rule, message) => findings.push({ key: `repository#${rule}`, message });
	checkRegistered(root, add);
	checkRenovate(root, present, add);
	if (tableless(readFileSync(join(root, MATRIX_FILE), "utf8")) !== tableless(withMatrix(root))) {
		add(
			"matrix",
			`${MATRIX_FILE}'s component matrix is stale: run node scripts/primitives-packages.ts --write.`,
		);
	}
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-packages.ts");
}

function checkFiles(dir: string, add: Add): void {
	for (const file of ROOT_FILES) {
		if (!existsSync(join(dir, file))) add(`file:${file}`, `add ${file}.`);
	}
	for (const file of UNLISTED_FILES) {
		if (existsSync(join(dir, file)))
			add(`file:${file}`, `${file} isn't in the standard: remove it or say why it's needed.`);
	}
	for (const sub of FOLDERS) {
		if (!existsSync(join(dir, sub))) add(`folder:${sub}`, `add ${sub}/.`);
	}
	if (!existsSync(join(dir, "src/index.ts"))) add("file:src/index.ts", "add src/index.ts.");
}

function checkManifest(folder: string, manifest: Manifest, add: Add): void {
	for (const field of FIELDS) {
		if (!(field in manifest)) add(`field:${field}`, `package.json lacks "${field}".`);
	}
	for (const field of Object.keys(manifest)) {
		if (!FIELDS.includes(field))
			add(`field:${field}`, `package.json's "${field}" isn't in the standard.`);
	}
	if (manifest.name !== `@sohedra/${folder}`) add("name", `name it @sohedra/${folder}.`);
	if (manifest.private !== true) add("private", "keep it private until it is released.");
	if ((manifest.sohedra?.runsOn ?? []).length === 0) {
		add("runsOn", 'say where it runs, as "sohedra": { "runsOn": [...] }.');
	}
	const scripts = manifest.scripts ?? {};
	for (const script of SCRIPTS) {
		if (!(script in scripts)) add(`script:${script}`, `add the "${script}" script.`);
	}
	for (const script of Object.keys(scripts)) {
		if (!SCRIPTS.includes(script))
			add(`script:${script}`, `the "${script}" script isn't in the standard.`);
	}
	for (const [script, command] of Object.entries(SAME_SCRIPTS)) {
		if (script in scripts && scripts[script] !== command) {
			add(`script:${script}`, `the "${script}" script runs \`${command}\` in every package.`);
		}
	}
}

/** One export for each component, the same subpaths in source and published, and the conditions. */
function checkExports(dir: string, manifest: Manifest, add: Add): void {
	const source = manifest.exports ?? {};
	const published = manifest.publishConfig?.exports ?? {};
	const components = folders(join(dir, "src/components"));
	const units = folders(join(dir, "src/foundation"));
	const onLynx = (manifest.sohedra?.runsOn ?? []).includes("lynx");
	for (const component of components) {
		if (!(`./${component}` in source)) add(`export:${component}`, `export ./${component}.`);
	}
	for (const [subpath, target] of Object.entries(source)) {
		const name = subpath.replace(/^\.\/(?:foundation\/)?/, "");
		const known =
			subpath === "." ||
			(subpath.startsWith("./foundation/") ? units.includes(name) : components.includes(name));
		if (!known) add(`export:${subpath}`, `${subpath} names no component or unit.`);
		if (!(subpath in published))
			add(`export:${subpath}`, `publishConfig.exports lacks ${subpath}.`);
		for (const file of Object.values(conditionsOf(subpath, target, onLynx, add))) {
			if (!existsSync(join(dir, file)))
				add(`export:${subpath}`, `${subpath} points to ${file}, which doesn't exist.`);
		}
	}
	for (const [subpath, target] of Object.entries(published)) {
		if (!(subpath in source))
			add(`export:${subpath}`, `publishConfig.exports has ${subpath}; exports doesn't.`);
		conditionsOf(subpath, target, onLynx, add);
	}
}

/** `target`'s files by condition, after checking the conditions; none when it isn't an object. */
function conditionsOf(
	subpath: string,
	target: unknown,
	onLynx: boolean,
	add: Add,
): Record<string, string> {
	if (typeof target !== "object" || target === null) {
		add(
			`export:${subpath}`,
			`give ${subpath} conditions (${REQUIRED_CONDITIONS.join(", ")}), not a path.`,
		);
		return {};
	}
	// Boundary: JSON has no type; an export's conditions map to paths.
	const files = target as Record<string, string>;
	const keys = Object.keys(files);
	const ordered = CONDITIONS.filter((condition) => keys.includes(condition));
	if (
		keys.join() !== ordered.join() ||
		!REQUIRED_CONDITIONS.every((condition) => keys.includes(condition)) ||
		(keys.includes("worker") && !onLynx)
	) {
		add(
			`export:${subpath}`,
			`give ${subpath} the conditions ${REQUIRED_CONDITIONS.join(", ")} (and worker, Lynx's main thread, only where Lynx runs the package), in the order ${CONDITIONS.join(", ")}.`,
		);
	}
	return files;
}

/** Core's Svelte range holds every platform's, and a Lynx package pins a minor. */
function checkSveltePeer(
	folder: string,
	manifest: Manifest,
	coreRange: string | undefined,
	add: Add,
): void {
	const range = manifest.peerDependencies?.svelte;
	if (range === undefined) {
		add("svelte-peer", 'list svelte in "peerDependencies".');
		return;
	}
	if (folder === "primitives-lynx" && !range.startsWith("~")) {
		add("svelte-peer", `pin Svelte to a minor (~), as every Lynx package does; it has ${range}.`);
	}
	const outer = coreRange === undefined ? undefined : bounds(coreRange);
	const inner = bounds(range);
	if (outer === undefined || inner === undefined) {
		add(
			"svelte-peer",
			`write the Svelte peer as ^x.y.z, ~x.y.z or x.y.z; core has ${coreRange}, this ${range}.`,
		);
	} else if (compare(inner[0], outer[0]) < 0 || compare(inner[1], outer[1]) > 0) {
		add("svelte-peer", `its Svelte peer ${range} reaches outside core's ${coreRange}.`);
	}
}

/** The versions `range` allows, as [lowest, first one past it]. */
function bounds(range: string): [number[], number[]] | undefined {
	const match = /^([~^]?)(\d+)\.(\d+)\.(\d+)$/.exec(range);
	if (match === null) return undefined;
	const [major, minor, patch] = [Number(match[2]), Number(match[3]), Number(match[4])];
	const low = [major, minor, patch];
	if (match[1] === "^") return [low, major > 0 ? [major + 1, 0, 0] : [0, minor + 1, 0]];
	if (match[1] === "~") return [low, [major, minor + 1, 0]];
	return [low, [major, minor, patch + 1]];
}

function compare(a: number[], b: number[]): number {
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
	return 0;
}

/** Core reaches both experts, a Lynx package the Lynx expert, and every package one. */
function checkLists(folder: string, add: Add): void {
	const file = `packages/${folder}/src/index.ts`;
	const reached = EXPERTS.filter((expert) => expert.owns(file) || isShared(file)).map(
		(expert) => expert.name,
	);
	const needed =
		folder === "primitives-core"
			? EXPERTS.map((expert) => expert.name)
			: folder === "primitives-lynx"
				? ["lynx"]
				: [EXPERTS[0]!.name];
	for (const expert of needed) {
		if (!reached.includes(expert))
			add(
				`expert:${expert}`,
				`scripts/expert-scope.ts doesn't give its files to the ${expert} expert.`,
			);
	}
}

/** Each primitives folder in packages/ is a platform in scripts/platforms.ts, or core. */
function checkRegistered(root: string, add: Add): void {
	for (const folder of folders(join(root, "packages"))) {
		if (!folder.startsWith("primitives-")) continue;
		if (!PRIMITIVES.includes(folder)) {
			add(`registered:${folder}`, `packages/${folder} isn't a platform in scripts/platforms.ts.`);
		}
	}
}

/** Renovate holds Svelte in every primitives package for the dashboard, as it does for a binding. */
function checkRenovate(root: string, present: readonly string[], add: Add): void {
	// Boundary: JSON has no type; Renovate's config has this shape.
	const config = JSON.parse(readFileSync(join(root, RENOVATE), "utf8")) as {
		packageRules?: { matchFileNames?: string[]; matchPackageNames?: string[] }[];
	};
	const rule = config.packageRules?.find(
		(candidate) =>
			candidate.matchPackageNames?.join() === "svelte" &&
			candidate.matchFileNames?.some((file) => file.startsWith("packages/primitives-")),
	);
	const listed = new Set(rule?.matchFileNames ?? []);
	for (const folder of present) {
		if (!listed.delete(`packages/${folder}/package.json`)) {
			add(
				`renovate:${folder}`,
				`${RENOVATE}'s Svelte hold for the primitives doesn't list packages/${folder}/package.json.`,
			);
		}
	}
	for (const file of listed)
		add(
			`renovate:${file}`,
			`${RENOVATE}'s Svelte hold lists ${file}, which no primitives package has.`,
		);
}

/** `MATRIX_FILE` with its component matrix made from the packages' folders. */
function withMatrix(root: string): string {
	const text = readFileSync(join(root, MATRIX_FILE), "utf8");
	const start = text.indexOf(MATRIX_START);
	const end = text.indexOf(MATRIX_END);
	if (start === -1 || end === -1) return `${text}\n${MATRIX_START}\n${MATRIX_END}\n`;
	const columns = ["core", ...(Object.keys(PLATFORMS) as PlatformName[])];
	const has = new Map(
		columns.map((column) => [
			column,
			new Set(folders(join(root, "packages", `primitives-${column}`, "src/components"))),
		]),
	);
	const rows = [...new Set([...has.values()].flatMap((set) => [...set]))].sort();
	const table = [
		`| Component | ${columns.map((column) => `\`${column}\``).join(" | ")} |`,
		`| --- | ${columns.map(() => "---").join(" | ")} |`,
		...rows.map(
			(row) =>
				`| ${row} | ${columns.map((column) => (has.get(column)!.has(row) ? "yes" : "")).join(" | ")} |`,
		),
	];
	return `${text.slice(0, start)}${MATRIX_START}\n\n${table.join("\n")}\n\n${text.slice(end)}`;
}

/** `text` with each table row's padding removed, as the formatter may align it. */
function tableless(text: string): string {
	return text
		.split("\n")
		.map((line) =>
			line.startsWith("|") ? line.replace(/ +/g, " ").replace(/-{3,}/g, "---") : line,
		)
		.join("\n");
}

function readManifest(root: string, folder: string): Manifest {
	// Boundary: JSON has no type; each field read is checked where it's read.
	return JSON.parse(
		readFileSync(join(root, "packages", folder, "package.json"), "utf8"),
	) as Manifest;
}

/** The folders directly in `dir`, none when it doesn't exist. */
function folders(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name);
}

if (import.meta.main) {
	if (process.argv.includes("--write")) {
		writeFileSync(MATRIX_FILE, withMatrix("."));
	}
	const problems = checkPrimitivesPackages(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
