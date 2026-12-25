import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { CompileOptions, PreprocessorGroup } from "svelte/compiler";

import { sohedraError, warnOnce } from "../shared/index.ts";

/** The module every component imports its renderer from. */
export const RENDERER_MODULE = "@sohedra/svelte-opentui/internal/renderer";

/** What a plugin takes. */
export interface PluginOptions {
	/**
	 * Options for Svelte's compiler, in place of the `compilerOptions` of the app's
	 * `svelte.config.js`. Those the terminal decides are refused: `generate`, `css`, `runes`,
	 * `fragments`, `customElement`, `preserveWhitespace`, `compatibility` and
	 * `experimental.customRenderer`. `NODE_ENV` decides `dev`, whatever is given here.
	 */
	compilerOptions?: CompileOptions;
}

/** The names of an app's Svelte config, as Svelte's own tools look for them. */
const CONFIG_FILES = ["js", "ts", "mjs", "mts"].map((extension) => `svelte.config.${extension}`);

/** The path of the Svelte config in `folder`; null when it has none. */
export function configIn(folder: string): string | null {
	const files = CONFIG_FILES.map((name) => path.join(folder, name));
	return files.find((file) => existsSync(file)) ?? null;
}

/** The `compilerOptions` of the Svelte config in `folder`; none when it has no config. */
export async function readCompilerOptions(folder: string): Promise<CompileOptions> {
	const file = configIn(folder);
	if (file === null) return {};
	// Boundary: the app's own file, whose shape is Svelte's convention.
	const { default: config } = (await import(pathToFileURL(file).href)) as {
		default?: { compilerOptions?: CompileOptions; preprocess?: Preprocess };
	};
	if (config === undefined) throw sohedraError("svelte_config", { file });
	const preprocessors = [config.preprocess ?? []].flat();
	if (preprocessors.some(({ markup, script }) => markup !== undefined || script !== undefined)) {
		warnOnce("preprocess", { file });
	}
	return config.compilerOptions ?? {};
}

type Preprocess = PreprocessorGroup | PreprocessorGroup[];

/**
 * Throws for an option that asks for what a component in the terminal can't be. An option may be a
 * function that decides for each file, as Svelte allows for some.
 */
export function refuseOptions(options: CompileOptions, filename: string): void {
	if (options.preserveWhitespace === true) throw sohedraError("preserve_whitespace", {});
	const fixed: [name: string, given: unknown, only: unknown][] = [
		["generate", options.generate, "client"],
		["runes", options.runes, true],
		["css", options.css, "external"],
		["fragments", options.fragments, "tree"],
		["customElement", options.customElement, false],
		["compatibility.componentApi", options.compatibility?.componentApi, 5],
		["experimental.customRenderer", options.experimental?.customRenderer, RENDERER_MODULE],
	];
	for (const [name, given, only] of fixed) {
		// Boundary: Svelte gives each of its option functions the file's name.
		const value: unknown =
			typeof given === "function"
				? (given as (file: { filename: string }) => unknown)({ filename })
				: given;
		if (value !== undefined && value !== only) {
			throw sohedraError("compiler_option", {
				name,
				value: JSON.stringify(value),
				only: JSON.stringify(only),
			});
		}
	}
}
