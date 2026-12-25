import type { CompileOptions } from "svelte/compiler";
import type { Plugin } from "vite";

import { sohedraError } from "../shared/index.ts";
import { compileFile, SVELTE_FILE } from "./compile.ts";
import { withSwap } from "./component-swap.ts";
import { sveltePackages, warnOfSvelteField } from "./packages.ts";
import { readCompilerOptions } from "./svelte-options.ts";
import type { PluginOptions } from "./svelte-options.ts";

/** Imports of a file's text or address, which Vite answers itself. */
const NOT_CODE = /[?&](raw|url)\b/;

/** OpenTUI's core finds its native library beside its own files, so no bundle takes it in. */
const CORE = "@opentui/core";
const CORE_IMPORT = /^@opentui\/core(\/|$)/;

/**
 * The plugin that compiles Svelte files for OpenTUI in Vite, Vitest and Rolldown.
 *
 * ```ts
 * // vite.config.ts: `vite build` makes dist/main.js, for Node.js and Bun
 * import { opentui } from "@sohedra/svelte-opentui/vite";
 * import { defineConfig } from "vite";
 *
 * export default defineConfig({ plugins: [opentui()], build: { ssr: "src/main.ts" } });
 * ```
 *
 * The bundle holds Svelte and everything else the app imports but `@opentui/core`, which has to be
 * installed where the bundle runs. Add a package with native code of its own to `ssr.external`.
 *
 * Rolldown alone builds for production unless `NODE_ENV` is `development`.
 */
export function opentui(options: PluginOptions = {}): Plugin {
	let isVite = false;
	let hmr = false;
	let development = false;
	let compilerOptions: CompileOptions = {};
	let conditions: string[] = [];
	/** What a bundle has in place of the environment it later runs in. */
	let nodeEnv: Record<string, string> = {};
	let bundled: true | string[] = true;

	async function start(folder: string, isDevelopment: boolean): Promise<void> {
		development = isDevelopment;
		compilerOptions = options.compilerOptions ?? (await readCompilerOptions(folder));
		const mode = development ? "development" : "production";
		nodeEnv = { "process.env.NODE_ENV": JSON.stringify(mode) };
		conditions = ["svelte-custom-renderer", "svelte", mode, "module", "node", "import", "default"];
	}

	return {
		name: "@sohedra/svelte-opentui",

		async config(config, { command }) {
			isVite = true;
			const isBuild = command === "build";
			if (isBuild && !config.build?.ssr) throw sohedraError("build_for_browser", {});
			const root = config.root ?? process.cwd();
			// Vite has set it by its command and mode.
			await start(root, process.env["NODE_ENV"] !== "production");
			const packages = sveltePackages(root);
			warnOfSvelteField(packages);
			// Node.js can't load a package's Svelte files itself, nor give them to another package.
			bundled = isBuild || packages.map(({ name }) => name);
			return {
				define: isBuild ? nodeEnv : {},
				resolve: { dedupe: ["svelte"] },
			};
		},
		/** Every environment runs in the terminal, that of a test which Vite calls `client` too. */
		configEnvironment() {
			return {
				resolve: {
					conditions,
					externalConditions: conditions,
					external: [CORE],
					noExternal: bundled,
				},
			};
		},
		configResolved(config) {
			const isServer = config.command === "serve" && process.env["VITEST"] === undefined;
			hmr = isServer && development && config.server.hmr !== false;
		},

		/** Rolldown by itself has no `config` to ask. */
		async options(input) {
			if (isVite) return null;
			await start(process.cwd(), process.env["NODE_ENV"] === "development");
			const { resolve, transform } = input;
			return {
				platform: "node",
				...input,
				resolve: {
					...resolve,
					conditionNames: [...conditions, ...(resolve?.conditionNames ?? [])],
				},
				transform: { ...transform, define: { ...nodeEnv, ...transform?.define } },
			};
		},
		resolveId: {
			filter: { id: CORE_IMPORT },
			handler: (id) => (isVite ? null : { id, external: true }),
		},

		transform: {
			// Before Vite's own step for TypeScript, which moves lines and takes the comments out.
			order: "pre",
			filter: { id: { include: SVELTE_FILE, exclude: NOT_CODE } },
			handler(source, id) {
				const [filename = id] = id.split("?");
				const file = compileFile(source, { filename, development, hmr, compilerOptions });
				file.warnings.forEach((warning) => this.warn(warning));
				const code = file.isHot ? withSwap(file.code) : file.code;
				return { code, map: file.map, moduleType: "js" };
			},
		},
	};
}
