import { readFileSync } from "node:fs";
// Bun has no `registerHooks`: a named import of it would fail before the message for Bun.
import nodeModule from "node:module";
import { fileURLToPath } from "node:url";
import { isMainThread } from "node:worker_threads";

import type { CompileOptions } from "svelte/compiler";

import { sohedraError } from "../shared/index.ts";
import { compileFile, SVELTE_FILE } from "./compile.ts";
import { watchFile, withHotReload } from "./hot-reload.ts";
import { isInPackage, runningAppFolder, sveltePackages, warnOfSvelteField } from "./packages.ts";
import { withInlineMap } from "./source-text.ts";
import { readCompilerOptions } from "./svelte-options.ts";

if (process.versions["bun"] !== undefined) {
	throw sohedraError("wrong_loader", {
		loader: "@sohedra/svelte-opentui/node",
		runtime: "Bun",
		command: "bun --preload @sohedra/svelte-opentui/bun app.ts",
	});
}

const DEVELOPMENT = process.env["NODE_ENV"] !== "production";
/** Svelte's client runtime, packages that hand out Svelte files, and messages in full. */
const CONDITIONS = ["svelte-custom-renderer", "svelte", ...(DEVELOPMENT ? ["development"] : [])];

/**
 * What a process has once, whoever imports it: a plugin the app loads from elsewhere may have its
 * own copies, and two copies of Svelte don't share a component.
 */
const SHARED = /^(svelte|@sohedra\/svelte-opentui|@opentui\/core)(\/|$)/;

let compilerOptions: CompileOptions = {};

if (DEVELOPMENT && !nodeModule.getSourceMapsSupport().enabled) {
	// Stack traces name the place in the file as written.
	nodeModule.setSourceMapsSupport(true);
}

nodeModule.registerHooks({
	resolve(specifier, context, nextResolve) {
		const conditions = [...new Set([...CONDITIONS, ...context.conditions])];
		const parentURL = SHARED.test(specifier) ? import.meta.url : context.parentURL;
		return nextResolve(specifier, { ...context, conditions, parentURL });
	},
	load(url, context, nextLoad) {
		if (!url.startsWith("file:")) return nextLoad(url, context);
		const filename = fileURLToPath(url);
		const hmr = DEVELOPMENT && compilerOptions.hmr === true;
		if (hmr && !isInPackage(filename)) {
			watchFile(filename, readFileSync(filename, "utf8"));
		}
		if (!SVELTE_FILE.test(url)) return nextLoad(url, context);
		const source = readFileSync(filename, "utf8");
		const options = { filename, development: DEVELOPMENT, hmr, compilerOptions };
		const { code, map, warnings, isHot } = compileFile(source, options);
		if (DEVELOPMENT) {
			warnings.forEach((warning) => console.warn(warning));
		}
		return {
			format: "module",
			source: withInlineMap({
				code: isHot ? withHotReload(code, { filename, id: url }) : code,
				map,
			}),
			shortCircuit: true,
		};
	},
});

const app = runningAppFolder();
if (app !== null) {
	// OpenTUI's worker runs this file too.
	if (DEVELOPMENT && isMainThread) {
		warnOfSvelteField(sveltePackages(app));
	}
	compilerOptions = await readCompilerOptions(app);
}
