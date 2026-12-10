// A package that runs on more than one platform never imports a binding: a binding is the one
// package that touches its platform, and the other platforms can't load it. A package says where it
// runs in its package.json, as `"sohedra": { "runsOn": ["web", "lynx"] }`.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { BINDINGS } from "./platforms.ts";
import { sourceFiles } from "./source-files.ts";

const DEPENDENCY_KINDS = [
	"dependencies",
	"devDependencies",
	"peerDependencies",
	"optionalDependencies",
] as const;
const SOURCE = /\.(?:[cm]?[jt]s|svelte)$/;
/** Each binding, with what matches an import of it or of one of its entries. */
const BINDING_IMPORTS = BINDINGS.map(({ name }) => ({
	name,
	imported: new RegExp(String.raw`["'\`]${name}(?:/[^"'\`]*)?["'\`]`),
}));

interface Manifest {
	name?: string;
	sohedra?: { runsOn?: string[] };
}

/** What is wrong with the packages of `root` that run on more than one platform. */
export function checkSharedPackages(root: string): string[] {
	const problems: string[] = [];
	for (const parent of ["packages", "modules"]) {
		if (!existsSync(join(root, parent))) continue;
		for (const entry of readdirSync(join(root, parent), { withFileTypes: true })) {
			const folder = `${parent}/${entry.name}`;
			const file = join(root, folder, "package.json");
			if (!entry.isDirectory() || !existsSync(file)) continue;
			// Boundary: JSON has no type.
			const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest & Record<string, unknown>;
			const runsOn = manifest.sohedra?.runsOn ?? [];
			if (runsOn.length < 2) continue;
			const platforms = runsOn.join(", ");
			for (const kind of DEPENDENCY_KINDS) {
				// Boundary: JSON has no type; the field is optional.
				const list = manifest[kind] as Record<string, string> | undefined;
				for (const { name } of BINDINGS) {
					if (list !== undefined && name in list) {
						problems.push(
							`${folder}/package.json lists ${name} under ${kind}. A package that runs on ${platforms} never imports a binding: use Svelte's own APIs and esm-env.`,
						);
					}
				}
			}
			for (const { file, path } of sourceFiles(root, {
				under: join(root, folder),
				names: SOURCE,
			})) {
				const source = readFileSync(path, "utf8");
				for (const { name, imported } of BINDING_IMPORTS) {
					if (imported.test(source)) {
						problems.push(
							`${file} imports ${name}, but ${folder} runs on ${platforms}. Use Svelte's own APIs and esm-env.`,
						);
					}
				}
			}
		}
	}
	return problems;
}
