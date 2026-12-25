import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { CompileOptions } from "svelte/compiler";

import type { SvelteLoaderOptions } from "./loaders/svelte-loader.ts";

/** The names Svelte's config file can have, as in Vite's plugin. */
const SVELTE_CONFIGS = ["js", "ts", "mjs", "mts"].map((type) => `svelte.config.${type}`);

/** What the build takes from the app's Svelte config; editors and other tools read more. */
export interface SvelteConfig {
	readonly compilerOptions?: CompileOptions;
	readonly preprocess?: SvelteLoaderOptions["preprocess"];
}

/** The files the app's Svelte config may be in. */
export function svelteConfigFiles(root: string): string[] {
	return SVELTE_CONFIGS.map((name) => path.join(root, name));
}

/** The app's Svelte config; an app may have none. */
export async function svelteConfig(root: string): Promise<SvelteConfig> {
	const file = svelteConfigFiles(root).find((each) => fs.existsSync(each));
	if (file === undefined) return {};
	// With its time, a restarted dev server reads an edited file again.
	const url = `${pathToFileURL(file).href}?t=${fs.statSync(file).mtimeMs}`;
	// Boundary: Svelte's config file exports its options as the default.
	const { default: config } = (await import(url)) as { readonly default?: SvelteConfig };
	if (config === undefined) throw new Error(`${file} has no default export.`);
	return config;
}

/** The app's compiler options that the build sets to something else. */
export function unfollowed(app: CompileOptions, fixed: CompileOptions): string[] {
	return Object.entries(fixed).flatMap(([name, value]) => {
		// Boundary: the names are of `CompileOptions`.
		const set: unknown = app[name as keyof CompileOptions];
		if (set === undefined || set === value || typeof set === "function") return [];
		return `svelte.config: compilerOptions.${name} is ${JSON.stringify(set)}, and Lynx apps are built with ${String(value)}.`;
	});
}
