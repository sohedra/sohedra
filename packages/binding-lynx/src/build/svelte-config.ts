import path from "node:path";

import type { CompileOptions } from "svelte/compiler";

import type { SvelteConfig } from "./app-config.ts";

/** The compiler options an app may set. The build sets the others itself. */
type AppCompilerOptions = Pick<
	CompileOptions,
	| "cssHash"
	| "discloseVersion"
	| "preserveComments"
	| "preserveWhitespace"
	| "rootDir"
	| "warningFilter"
> & {
	readonly experimental?: Pick<NonNullable<CompileOptions["experimental"]>, "async">;
};

export interface AppConfig {
	readonly compilerOptions?: AppCompilerOptions;
	readonly preprocess?: SvelteConfig["preprocess"];
}

/**
 * An app's `svelte.config.js`, with what the build sets by itself: editors and `svelte-check` read
 * only this file, and check a component as it is built.
 *
 * ```js
 * import { defineConfig } from "@sohedra/svelte-lynx/svelte-config";
 *
 * export default defineConfig({ preprocess: [] });
 * ```
 */
export function defineConfig(config: AppConfig = {}): SvelteConfig {
	const { compilerOptions = {} } = config;
	const renderer = `../background/elements/renderer${path.extname(import.meta.filename)}`;
	return {
		...config,
		compilerOptions: {
			...compilerOptions,
			css: "external",
			runes: true,
			experimental: {
				...compilerOptions.experimental,
				customRenderer: path.join(import.meta.dirname, renderer),
			},
			warningFilter(warning) {
				// The colon of `main-thread:ontap` is meant.
				const isMainThreadName =
					warning.code === "attribute_illegal_colon" &&
					warning.frame?.includes("main-thread:") === true;
				return !isMainThreadName && (compilerOptions.warningFilter?.(warning) ?? true);
			},
		},
	};
}
