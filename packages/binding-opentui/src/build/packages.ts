import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";

/** What an `exports` entry can be: a file, or the choice by conditions, or a list to try. */
type ExportTarget = string | null | ExportTarget[] | { [condition: string]: ExportTarget };

interface Manifest {
	name?: string;
	svelte?: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
	exports?: ExportTarget;
}

/** An installed package. */
export interface InstalledPackage {
	name: string;
	folder: string;
	manifest: Manifest;
}

/** The package whose `package.json` is in `folder`; null when there is none. */
export function packageIn(folder: string): InstalledPackage | null {
	const file = path.join(folder, "package.json");
	if (!existsSync(file)) return null;
	// Boundary: a package's own file, whose shape is npm's convention.
	const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest;
	return { name: manifest.name ?? "", folder: realpathSync(folder), manifest };
}

/** This package, where its files run as they are installed; null in a bundle, which holds them. */
export function ownPackage(): InstalledPackage | null {
	const own = packageIn(path.join(import.meta.dirname, "../.."));
	return own?.name === "@sohedra/opentui" ? own : null;
}

/** The package `folder` is in: that of the nearest `package.json` at or above it. */
function packageAround(folder: string): InstalledPackage | null {
	const found = packageIn(folder);
	const parent = path.dirname(folder);
	return found !== null || parent === folder ? found : packageAround(parent);
}

/** Whether `filename` belongs to an installed package, not to the app or its workspace. */
export function isInPackage(filename: string): boolean {
	return /[\\/]node_modules[\\/]/.test(filename);
}

/**
 * The folder of the app this process runs, which may start in any other folder: that of the package
 * its entry file is in. A tool from `node_modules` runs the app of the current folder. Null for a
 * file in no package, such as an executable.
 */
export function runningAppFolder(): string | null {
	const entry = process.argv[1];
	const isApp = entry !== undefined && !isInPackage(entry);
	// `node .` names the entry by its folder; a file holds no `package.json`, so its folder is next.
	return packageAround(isApp ? entry : process.cwd())?.folder ?? null;
}

/** The package that code in `folder` gets when it imports `name`. */
export function findPackage(name: string, folder: string): InstalledPackage | null {
	const installed = packageIn(path.join(folder, "node_modules", name));
	if (installed !== null) return installed;
	const parent = path.dirname(folder);
	return parent === folder ? null : findPackage(name, parent);
}

function isMadeWithSvelte({ manifest }: InstalledPackage): boolean {
	return (
		manifest.svelte !== undefined ||
		manifest.dependencies?.["svelte"] !== undefined ||
		manifest.peerDependencies?.["svelte"] !== undefined
	);
}

/**
 * The packages made with Svelte that the app in `folder` uses, itself or through another of them.
 * Such a package asks for Svelte as a peer, so that the app and all its packages have one.
 */
export function sveltePackages(folder: string): InstalledPackage[] {
	const found = new Map<string, InstalledPackage>();
	const visit = (from: InstalledPackage, names: string[]): void => {
		for (const name of names) {
			const installed = findPackage(name, from.folder);
			if (installed === null || found.has(name) || !isMadeWithSvelte(installed)) continue;
			found.set(name, installed);
			visit(installed, Object.keys(installed.manifest.dependencies ?? {}));
		}
	};
	const app = packageAround(folder);
	if (app !== null) {
		const { dependencies, devDependencies } = app.manifest;
		visit(app, Object.keys({ ...dependencies, ...devDependencies }));
	}
	return [...found.values()];
}

function fileOf(target: ExportTarget, conditions: ReadonlySet<string>): string | null {
	if (target === null || typeof target === "string") return target;
	const choices = Array.isArray(target)
		? target
		: Object.entries(target)
				.filter(([condition]) => condition === "default" || conditions.has(condition))
				.map(([, choice]) => choice);
	for (const choice of choices) {
		const file = fileOf(choice, conditions);
		if (file !== null) return file;
	}
	return null;
}

/**
 * What a package exports, by the names an app imports, each with its file under `conditions`.
 *
 * @workaround package-exports kind=tooling delete-when="a runtime plugin of Bun can add conditions, or gets onResolve for the name of a package"
 */
export function exportsOf(
	{ name, folder, manifest }: InstalledPackage,
	conditions: ReadonlySet<string>,
): Map<string, string> {
	const { exports = {} } = manifest;
	const isMap = typeof exports === "object" && Object.keys(exports ?? {})[0]?.startsWith(".");
	// Boundary: npm's rule is that the keys are all paths or all conditions.
	const entries = Object.entries(
		(isMap ? exports : { ".": exports }) as Record<string, ExportTarget>,
	);
	const files = new Map<string, string>();
	const add = (subpath: string, file: string): void => {
		files.set(path.posix.join(name, subpath), path.join(folder, file));
	};
	// Of two entries for one name the more exact one holds, so it is added last.
	const patterns = entries
		.filter(([subpath]) => subpath.includes("*"))
		.toSorted(([a], [b]) => a.indexOf("*") - b.indexOf("*"));
	for (const [subpath, target] of patterns) {
		const pattern = fileOf(target, conditions);
		for (const [match, file] of pattern === null ? [] : matchesOf(pattern, folder)) {
			add(
				subpath.replace("*", () => match),
				file,
			);
		}
	}
	for (const [subpath, target] of entries) {
		const file = fileOf(target, conditions);
		if (file !== null && !subpath.includes("*")) {
			add(subpath, file);
		}
	}
	return files;
}

/** What means something in a regular expression. */
const SPECIAL = /[$()+.?[\\\]^{|}]/g;

/**
 * The files in `folder` that a pattern such as `./dist/*.svelte` stands for, each with what its `*`
 * is there. None for a pattern without a `*`: one file under any name, which no list can hold.
 */
function matchesOf(pattern: string, folder: string): [match: string, file: string][] {
	const [before, ...after] = pattern
		.split("*")
		.map((part) => part.replace(SPECIAL, (special) => `\\${special}`));
	const top = path.join(folder, path.dirname(pattern.slice(0, pattern.indexOf("*") + 1)));
	if (after.length === 0 || !existsSync(top)) return [];
	// Each further `*` is the same text again.
	const matching = new RegExp(`^${before}(.+)${after.join("\\1")}$`);
	const matches: [string, string][] = [];
	for (const entry of readdirSync(top, { recursive: true, withFileTypes: true })) {
		if (!entry.isFile()) continue;
		const inPackage = path.relative(folder, path.join(entry.parentPath, entry.name));
		const file = `./${inPackage.replaceAll(path.sep, "/")}`;
		const match = matching.exec(file)?.[1];
		if (match !== undefined) {
			matches.push([match, file]);
		}
	}
	return matches;
}
