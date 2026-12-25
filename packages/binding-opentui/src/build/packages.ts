import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";

import { warnOnce } from "../shared/index.ts";
import { configIn } from "./svelte-options.ts";

const BINDING = "@sohedra/svelte-opentui";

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
	return own?.name === BINDING ? own : null;
}

/**
 * The package `folder` is in: that of the nearest `package.json` at or above it. One that only says
 * how Node.js reads the files beside it, `{ "type": "module" }`, is part of the package around it.
 */
function packageAround(folder: string): InstalledPackage | null {
	const found = packageIn(folder);
	const parent = path.dirname(folder);
	if (parent === folder || (found !== null && isWhole(found))) return found;
	return packageAround(parent) ?? found;
}

function isWhole({ folder, manifest }: InstalledPackage): boolean {
	const { name, dependencies, devDependencies } = manifest;
	return (name ?? dependencies ?? devDependencies) !== undefined || configIn(folder) !== null;
}

/** Whether `filename` belongs to an installed package, not to the app or its workspace. */
export function isInPackage(filename: string): boolean {
	return /[\\/]node_modules[\\/]/.test(filename);
}

/**
 * The folder of the app this process runs, which may start in any other folder: that of the package
 * its entry file is in. Null for a file in no package, such as an executable.
 *
 * An entry in `node_modules` is an installed app or a tool that runs the app of the current folder,
 * as a test runner does. An installed app brings the binding, in its bundle or as a dependency. A
 * tool does not, but the app it runs asks for it: any other folder is somebody else's project.
 */
export function runningAppFolder(): string | null {
	const current = packageAround(process.cwd());
	const [, entry] = process.argv;
	if (entry === undefined) return current?.folder ?? null;
	const file = realFile(entry);
	// `node .` names the entry by its folder; a file holds no `package.json`, so its folder is next.
	const own = packageAround(file);
	const isTool = isInPackage(file) && ownPackage() !== null && !asksForBinding(own);
	if (!isTool) return own?.folder ?? null;
	return asksForBinding(current) ? current!.folder : null;
}

/** The file behind the link that a command's name in a `bin` folder is. */
function realFile(entry: string): string {
	try {
		return realpathSync(entry);
	} catch {
		// Node.js runs `main` for `main.js`, and an executable names a file that is only in itself.
		return entry;
	}
}

function asksForBinding(installed: InstalledPackage | null): boolean {
	const { dependencies, devDependencies, peerDependencies } = installed?.manifest ?? {};
	return Object.hasOwn({ ...dependencies, ...devDependencies, ...peerDependencies }, BINDING);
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
 * The packages made with Svelte that the app in `folder` uses, itself or through other packages,
 * and those packages too. The app's own dependencies come first, and a package after what uses it.
 * There may be two of one name, in two versions.
 */
export function sveltePackages(folder: string): InstalledPackage[] {
	const app = packageAround(folder);
	if (app === null) return [];
	const { dependencies, devDependencies } = app.manifest;
	/** What was found so far, by its folder, each with what uses it. */
	const users = new Map<string, InstalledPackage[]>();
	const found: InstalledPackage[] = [];
	const visit = (user: InstalledPackage, names: string[]): void => {
		for (const name of names) {
			const installed = findPackage(name, user.folder);
			if (installed === null) continue;
			const known = users.get(installed.folder);
			if (known === undefined) {
				users.set(installed.folder, [user]);
				found.push(installed);
			} else {
				known.push(user);
			}
		}
	};
	visit(app, Object.keys({ ...dependencies, ...devDependencies }));
	// The list grows while it is read.
	for (const installed of found) {
		visit(installed, Object.keys(installed.manifest.dependencies ?? {}));
	}

	const leadToSvelte = new Set<string>();
	const mark = (installed: InstalledPackage): void => {
		if (leadToSvelte.has(installed.folder)) return;
		leadToSvelte.add(installed.folder);
		users.get(installed.folder)?.forEach(mark);
	};
	found.filter(isMadeWithSvelte).forEach(mark);
	return found.filter((installed) => leadToSvelte.has(installed.folder));
}

/**
 * In development, warns of a package that names its Svelte files only in the `svelte` field of its
 * `package.json`: no runtime reads it, so an import gets the files compiled for a browser.
 */
export function warnOfSvelteField(packages: InstalledPackage[]): void {
	for (const { name, manifest } of packages) {
		if (manifest.svelte !== undefined && manifest.exports === undefined) {
			warnOnce("svelte_field", { name, file: path.posix.join(name, manifest.svelte) });
		}
	}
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
