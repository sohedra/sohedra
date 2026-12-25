import { readFileSync } from "node:fs";
import path from "node:path";

import { sohedraError, warnOnce } from "../shared/index.ts";
import { compileFile, SVELTE_FILE } from "./compile.ts";
import type { CompileFileOptions } from "./compile.ts";
import { RUNS_AGAIN, watchFile, withHotReload } from "./hot-reload.ts";
import {
	exportsOf,
	findPackage,
	isInPackage,
	ownPackage,
	runningAppFolder,
	sveltePackages,
	warnOfSvelteField,
} from "./packages.ts";
import { withInlineMap } from "./source-text.ts";
import { readCompilerOptions } from "./svelte-options.ts";
import type { PluginOptions } from "./svelte-options.ts";

interface LoadedFile {
	contents: string;
	loader: "js";
}

interface BunBuildConfig {
	conditions?: string | string[];
	define?: Record<string, string>;
	external?: string[];
	/** Set for an executable. */
	compile?: unknown;
}

/** What the plugin uses of Bun's `PluginBuilder`, which Node's types don't declare. */
interface BunBuild {
	/** The options of `Bun.build`; missing when the plugin loads the files of a running app. */
	config?: BunBuildConfig;
	onResolve(
		options: { filter: RegExp },
		resolve: (args: { path: string; resolveDir: string }) => { path: string },
	): unknown;
	onLoad(options: { filter: RegExp }, load: (args: { path: string }) => LoadedFile): unknown;
	module(name: string, load: () => LoadedFile): unknown;
}

/** A plugin of Bun, for `Bun.build` and `Bun.plugin`. */
export interface BunPlugin {
	name: string;
	setup(build: BunBuild): Promise<void>;
}

interface BunRuntime {
	plugin(plugin: BunPlugin): Promise<void>;
	resolveSync(name: string, folder: string): string;
	Transpiler: new (options: { loader: "ts" }) => { scan(code: string): { exports: string[] } };
}

// Boundary: Node's types don't know Bun's global, and on Node.js it is missing.
const { Bun: bun } = globalThis as unknown as { Bun?: BunRuntime };
if (bun === undefined) {
	throw sohedraError("wrong_loader", {
		loader: "@sohedra/svelte-opentui/bun",
		runtime: "Node.js",
		command: "node --import @sohedra/svelte-opentui/node app.ts",
	});
}
const { resolveSync } = bun;
const typescript = new bun.Transpiler({ loader: "ts" });

/** Exports read by their path, as OpenTUI's worker is by OpenTUI: as modules they would have none. */
const READ_AS_FILES = /\/(package\.json|parser\.worker)$/;

const SVELTE_IMPORT_WITH_QUERY = /\.svelte(\.([^.\\/?]+\.)*(js|ts))?\?/;

/**
 * The plugin that compiles Svelte files for `Bun.build`, for a bundle or an executable. It is built
 * for production unless `NODE_ENV` is `development`.
 *
 * ```ts
 * import { opentui } from "@sohedra/svelte-opentui/bun";
 *
 * await Bun.build({
 *   entrypoints: ["src/main.ts"],
 *   compile: { outfile: "my-app" },
 *   plugins: [opentui()],
 * });
 * ```
 *
 * A bundle that is no executable needs `@opentui/core` installed where it runs.
 *
 * An app that runs from its files needs only `bun --preload @sohedra/svelte-opentui/bun src/main.ts`.
 */
export function opentui(options: PluginOptions = {}): BunPlugin {
	return {
		name: "@sohedra/svelte-opentui",
		async setup(build) {
			const loading =
				build.config === undefined
					? await prepareRun(build, options)
					: await prepareBundle(build, build.config, options);
			compileSvelteFiles(build, loading);
		},
	};
}

/** How `compileSvelteFiles` compiles each file. */
interface Loading extends Pick<CompileFileOptions, "development" | "compilerOptions"> {
	/** Whether a component is swapped in the running app when its file changes. */
	hmr: boolean;
	showsWarnings: boolean;
}

async function prepareBundle(
	build: BunBuild,
	config: BunBuildConfig,
	options: PluginOptions,
): Promise<Loading> {
	const mode = process.env["NODE_ENV"] === "development" ? "development" : "production";
	const conditions = ["svelte-custom-renderer", "svelte", mode];
	config.conditions = [...conditions, ...[config.conditions ?? []].flat()];
	config.define = { "process.env.NODE_ENV": JSON.stringify(mode), ...config.define };
	if (!config.compile) {
		// Its native library is a package of its own for each platform, of which one is installed.
		config.external = ["@opentui/core", ...(config.external ?? [])];
	}
	// The bundler looks for a file whose name has the query in it.
	build.onResolve({ filter: SVELTE_IMPORT_WITH_QUERY }, ({ path: id, resolveDir }) => {
		const [name = id, query] = id.split("?");
		return { path: `${resolveSync(name, resolveDir)}?${query}` };
	});
	return {
		development: mode === "development",
		compilerOptions: options.compilerOptions ?? (await readCompilerOptions(process.cwd())),
		hmr: false,
		showsWarnings: true,
	};
}

async function prepareRun(build: BunBuild, options: PluginOptions): Promise<Loading> {
	const development = process.env["NODE_ENV"] !== "production";
	const app = runningAppFolder();
	const mode = development ? "development" : "production";
	const conditions = new Set(["svelte-custom-renderer", "svelte", mode, "bun", "import"]);
	const runsAgain = development && RUNS_AGAIN;
	for (const [name, file] of runtimeModules(app, conditions)) {
		const isBinding = name === "@sohedra/svelte-opentui";
		const contents = (): string =>
			(isBinding && runsAgain ? endAppsFirst(file) : "") + reexport(file);
		build.module(name, () => ({ contents: contents(), loader: "js" }));
	}
	const compilerOptions =
		options.compilerOptions ?? (app === null ? {} : await readCompilerOptions(app));
	return {
		development,
		compilerOptions,
		// Bun itself does not see that a Svelte file changed, `bun --hot` included.
		hmr: runsAgain || (development && compilerOptions.hmr === true),
		showsWarnings: development,
	};
}

function compileSvelteFiles(build: BunBuild, { showsWarnings, ...loading }: Loading): void {
	build.onLoad({ filter: SVELTE_FILE }, ({ path: id }) => {
		const [filename = id] = id.split("?");
		const source = readFileSync(filename, "utf8");
		if (loading.hmr && !isInPackage(filename)) {
			watchFile(filename, source);
		}
		const { code, map, warnings, isHot } = compileFile(source, { filename, ...loading });
		if (showsWarnings) {
			warnings.forEach((warning) => console.warn(warning));
		}
		const contents = withInlineMap({
			code: isHot ? withHotReload(code, { filename, id }) : code,
			map,
		});
		return { contents, loader: "js" };
	});
}

/**
 * Modules by the name an import has, with the file each gets while an app runs. Bun takes no
 * conditions from a plugin, and it asks none where a package's name leads; but it does take modules
 * by name. So Svelte's are its client's, and a plugin the app loads from elsewhere, with copies of
 * its own, gets the app's Svelte, binding and OpenTUI.
 */
function runtimeModules(
	appFolder: string | null,
	conditions: ReadonlySet<string>,
): Map<string, string> {
	const modules = new Map<string, string>();
	const own = ownPackage();
	// A bundled app shares its modules with shareRuntimeModules().
	if (own === null) return modules;

	const withoutSvelte = new Set(conditions);
	withoutSvelte.delete("svelte");
	const packages = appFolder === null ? [] : sveltePackages(appFolder);
	warnOfSvelteField(packages);
	const folders = new Map<string, string>();
	for (const installed of packages) {
		const { name: packageName, folder } = installed;
		const used = folders.get(packageName);
		if (used !== undefined) {
			warnOnce("two_versions", { name: packageName, used, unused: folder });
			continue;
		}
		folders.set(packageName, folder);
		const others = exportsOf(installed, withoutSvelte);
		for (const [name, file] of exportsOf(installed, conditions)) {
			if (others.get(name) !== file) {
				modules.set(name, file);
			}
		}
	}

	const svelte = findPackage("svelte", own.folder);
	const shared = [
		own,
		svelte,
		svelte && findPackage("esm-env", svelte.folder),
		findPackage("@opentui/core", own.folder),
	];
	for (const installed of shared) {
		if (installed === null) continue;
		for (const [name, file] of exportsOf(installed, conditions)) {
			if (!READ_AS_FILES.test(name)) {
				modules.set(name, file);
			}
		}
	}
	return modules;
}

/**
 * Code that ends the apps still running before the binding's own `entry` gives its exports. `bun
 * --hot` runs a changed program again, all of it, over the one before.
 */
function endAppsFirst(entry: string): string {
	const extension = path.extname(entry);
	const file = path.join(path.dirname(entry), "app", `running-apps${extension}`);
	return `import { endRunningApps } from ${JSON.stringify(file)};await endRunningApps();`;
}

/** A module that is `file` under another name. `export *` alone would leave out its default export. */
function reexport(file: string): string {
	const from = JSON.stringify(file);
	const hasDefault =
		file.endsWith(".svelte") ||
		typescript.scan(readFileSync(file, "utf8")).exports.includes("default");
	return `export * from ${from};${hasDefault ? `export { default } from ${from};` : ""}`;
}

await bun.plugin(opentui());
