import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { CssExtractRspackPlugin } from "@lynx-js/css-extract-webpack-plugin";
import type { CssExtractRspackPluginOptions } from "@lynx-js/css-extract-webpack-plugin";
import { pluginLynx } from "@lynx-js/rsbuild-plugin";
import type { LynxConfig } from "@lynx-js/rsbuild-plugin";
import { RuntimeWrapperWebpackPlugin } from "@lynx-js/runtime-wrapper-webpack-plugin";
import { LynxEncodePlugin, LynxTemplatePlugin } from "@lynx-js/template-webpack-plugin";
import type { ChainIdentifier, RsbuildPlugin, Rspack, RspackChain } from "@rsbuild/core";
import type { CompileOptions, Warning } from "svelte/compiler";

import { bareAttributesSource, typedValuesSource } from "./attributes.ts";
import {
	addDevClient,
	addMainThreadClient,
	declareHotUpdateHooks,
	HOT_UPDATES,
	mainThreadEntryOf,
	replaceable,
	runsAgain,
} from "./hmr.ts";
import type { MainThreadFunctionsOptions } from "./main-thread-functions.ts";
import { mainThreadFunctionsSource } from "./main-thread-functions.ts";
import { CSS_QUERY } from "./svelte-loader.ts";
import type { SvelteLoaderOptions } from "./svelte-loader.ts";

const NAME = "sohedra:svelte-lynx";

/** Where Lynx's plugin exposes its config to other plugins. */
const LYNX_CONFIG = Symbol.for("@lynx-js/rsbuild-plugin:config");

/** The Lynx release bundles are made for. Older ones refuse them. */
const TARGET_SDK_VERSION = "4.3";

/** The bundler's layer of each thread: it builds a module once per layer that reaches it. */
const MAIN_THREAD_LAYER = "svelte:main-thread";
const BACKGROUND_LAYER = "svelte:background";

/**
 * `queueMicrotask` for the background's script: Svelte calls it, and Lynx has it only on `lynx`.
 * One the app installed as a global comes first.
 *
 * @workaround svelte-queue-microtask kind=lynx-gap delete-when="Lynx's background has a global queueMicrotask"
 */
const QUEUE_MICROTASK = `function queueMicrotask(callback) {
	if (globalThis.queueMicrotask) globalThis.queueMicrotask(callback);
	else lynx.queueMicrotask(callback);
}`;

/**
 * `replaceAll` for both scripts: Svelte calls it, for an element with a `style` and a `style:`
 * directive and, in development, for a function called in markup.
 *
 * @workaround svelte-replace-all kind=lynx-gap delete-when="both of Lynx's engines have String.prototype.replaceAll"
 */
const REPLACE_ALL = `if (!String.prototype.replaceAll) {
	Object.defineProperty(String.prototype, "replaceAll", {
		configurable: true,
		writable: true,
		value: function replaceAll(pattern, replacement) {
			if (Object.prototype.toString.call(pattern) !== "[object RegExp]") {
				pattern = new RegExp(String(pattern).replace(/[\\\\^$.*+?()[\\]{}|]/g, "\\\\$&"), "g");
			} else if (!pattern.global) {
				throw new TypeError("replaceAll needs a regular expression with the g flag.");
			}
			return this.replace(pattern, replacement);
		},
	});
}`;

/** The background's scripts of lazy bundles, as Lynx's plugin names them. */
const LAZY_BACKGROUND = /(?:^|\/)lazy-bundle\/.+\/background(?:\.[^/]+)?\.js$/;

/** The names Svelte's config file can have, as in Vite's plugin. */
const SVELTE_CONFIGS = ["js", "ts", "mjs", "mts"].map((type) => `svelte.config.${type}`);

/** What the build takes from the app's Svelte config; editors and other tools read more. */
interface SvelteConfig {
	readonly compilerOptions?: CompileOptions;
	readonly preprocess?: SvelteLoaderOptions["preprocess"];
}

/** Where a page's output goes, from the output folder. */
interface PagePaths {
	readonly bundle: string;
	/** The folder of the scripts the bundle is made from. */
	readonly scripts: string;
	/** The name of a lazy bundle, when the app's config sets one. */
	readonly lazyBundles: string | undefined;
}

/** The files of a page's two scripts. */
interface Page {
	/** The entry of the main thread's script. */
	readonly mainThreadEntry: string;
	/** The entry of the background's script. */
	readonly entry: string;
	readonly mainThread: string;
	readonly background: string;
}

/** What a thread's copy of the app is built with. */
interface ThreadBuild {
	readonly layer: string;
	/** The export conditions the thread resolves packages with. */
	readonly conditions: readonly string[];
	readonly svelte: SvelteLoaderOptions;
	readonly functions: MainThreadFunctionsOptions;
}

/** Builds a Svelte app for Lynx: each entry becomes one Lynx bundle with a script per thread. */
export function pluginSvelteLynx(): RsbuildPlugin[] {
	return [...pluginLynx(), { name: NAME, setup }];
}

const setup: RsbuildPlugin["setup"] = (api) => {
	// Packages ship newer syntax than Lynx's engines read, Svelte among them.
	api.modifyRsbuildConfig((config, { mergeRsbuildConfig }) => {
		const paths = SVELTE_CONFIGS.map((name) => path.join(api.context.rootPath, name));
		const watchFiles = { paths, type: "restart" } as const;
		return mergeRsbuildConfig({ source: { include: [/.*/] }, dev: { watchFiles } }, config);
	});

	api.modifyBundlerChain(async (chain, { CHAIN_ID, environment, isDev, rspack }) => {
		const lynx = api.useExposed<LynxConfig>(LYNX_CONFIG);
		if (lynx === undefined) throw new Error("Lynx's Rsbuild plugin exposed no config.");
		const { dev } = environment.config;
		const isServed = isDev && api.context.action === "dev";
		const hmr = isServed && dev.hmr;
		const config = await svelteConfig(api.context.rootPath);
		const fixed = { css: "external", dev: isDev, runes: true } as const;
		for (const problem of unfollowed(config.compilerOptions ?? {}, fixed)) {
			api.logger.warn(problem);
		}
		// Svelte names scoped classes after a file's path from here, not from where the build runs.
		const compilerOptions = { rootDir: api.context.rootPath, ...config.compilerOptions };
		const threads = threadBuilds({ ...config, compilerOptions }, fixed, hmr);
		const cache: Rspack.Configuration["cache"] = chain.get("cache");
		if (typeof cache === "object" && cache.type === "persistent") {
			const configs = SVELTE_CONFIGS.map((name) => path.join(api.context.rootPath, name));
			const used = [import.meta.filename, ...configs];
			chain.cache({ ...cache, buildDependencies: [...(cache.buildDependencies ?? []), ...used] });
		}

		// Each thread loads one script.
		chain.optimization.splitChunks(false);

		const { output } = api.getRsbuildConfig("original");
		const hasAddress = isServed || output?.assetPrefix !== undefined;
		const pages = addPages(chain, hasAddress, (entryName) => ({
			bundle: lynx.resolveBundleFilename({ entryName, platform: environment.name }),
			scripts: lynx.resolveIntermediateDir({ entryName }),
			lazyBundles: lynx.resolveLazyBundleFilename({ platform: environment.name }),
		}));
		chain.plugin(`${NAME}:mark`).use({
			apply: (compiler: Rspack.Compiler) => markMainThread(compiler, pages),
		});
		chain.plugin(`${NAME}:lazy-bundles`).use({ apply: returnLazyChunks });
		chain.plugin(`${NAME}:chunk-load-timeout`).use({ apply: defineChunkLoadTimeout });
		if (hmr || (isServed && dev.liveReload !== false)) {
			for (const { entry } of pages) {
				const client = hmr ? bindingFile("hmr/hmr.bts") : null;
				addDevClient(chain, { entry, layer: BACKGROUND_LAYER, client });
			}
		}
		if (hmr) {
			for (const { mainThreadEntry } of pages) {
				const client = bindingFile("hmr/hmr.mts");
				addMainThreadClient(chain, { entry: mainThreadEntry, layer: MAIN_THREAD_LAYER, client });
			}
			chain.plugin(`${NAME}:hot-update-hooks`).use({ apply: declareHotUpdateHooks });
			// A page that loaded a failed build's update couldn't load the one that fixes it.
			chain.optimization.emitOnErrors(false);
		}
		const backgroundFiles = [...pages.map((page) => page.background), HOT_UPDATES, LAZY_BACKGROUND];
		chain
			.plugin(`${NAME}:queue-microtask`)
			.use(rspack.BannerPlugin, [{ banner: QUEUE_MICROTASK, raw: true, include: backgroundFiles }]);
		const scripts = pages.flatMap(({ mainThread, background }) => [mainThread, background]);
		chain
			.plugin(`${NAME}:replace-all`)
			.use(rspack.BannerPlugin, [{ banner: REPLACE_ALL, raw: true, include: scripts }]);
		chain
			.plugin(`${NAME}:wrapper`)
			.use(RuntimeWrapperWebpackPlugin, [
				{ test: backgroundFiles, targetSdkVersion: TARGET_SDK_VERSION },
			]);
		chain.plugin(`${NAME}:css-rules`).use({ apply: turnOnFeatures });
		chain.plugin(`${NAME}:encode`).use(LynxEncodePlugin, [{}]);

		const swc = chain.module
			.rule(CHAIN_ID.RULE.JS)
			.oneOf(CHAIN_ID.ONE_OF.JS_MAIN)
			.use(CHAIN_ID.USE.SWC);
		addThreadRules(chain, threads.mainThread, swc);
		addThreadRules(chain, threads.background, swc);
		// Svelte compiles modules with runes as JavaScript.
		chain.module
			.rule(`${NAME}:module-types`)
			.test(/\.svelte(?:\.[^./\\]+)*\.ts$/)
			.use("types")
			.loader(swc.get("loader"))
			.options({ jsc: { parser: { syntax: "typescript" }, target: "esnext" } });
		chain.resolve.mainFields.prepend("svelte").add("...");
		// A library may have its own Svelte installed, and two copies don't see each other's state.
		chain.plugin(`${NAME}:one-svelte`).use(rspack.NormalModuleReplacementPlugin, [
			/^svelte(?:\/|$)/,
			(request: { context: string }) => {
				request.context = api.context.rootPath;
			},
		]);
		chain.module
			.rule(`${NAME}:component-css`)
			.test(/\.svelte\.css$/)
			.resourceQuery(new RegExp(`^\\?${CSS_QUERY}$`))
			.enforce("pre")
			.use("svelte")
			.loader(bindingFile("build/svelte-loader"))
			.options(threads.background.svelte);
		// It extracts CSS like Rspack's own, and also sends edited CSS to a running page.
		chain
			.plugin(CHAIN_ID.PLUGIN.MINI_CSS_EXTRACT)
			.init((_plugin, [options]: CssExtractRspackPluginOptions[]) => {
				const { cssPlugins } = LynxTemplatePlugin.defaultOptions;
				return new CssExtractRspackPlugin({ ...options, cssPlugins });
			});

		chain.module
			.rule(`${NAME}:escape`)
			.test(/\.(?:[cm]?[jt]s|svelte)$/)
			.enforce("post")
			.use("escape")
			.loader(bindingFile("build/escape-loader"));
		// Svelte's server runtime imports two of Node's modules when it runs, and goes on without them.
		chain
			.plugin(`${NAME}:async-hooks`)
			.use(rspack.IgnorePlugin, [{ resourceRegExp: /^node:async_hooks$/ }]);
		chain.module
			.rule(`${NAME}:crypto`)
			.test(/svelte[\\/]src[\\/]internal[\\/]server[\\/]crypto\.js$/)
			.parser({ importDynamic: false });
	});

	// Rsbuild's plugins for Sass and Less copy its CSS rule, so this comes after them.
	api.modifyBundlerChain({
		order: "post",
		handler(chain, { CHAIN_ID }) {
			for (const rule of chain.module.rules.values()) {
				for (const [name, files] of Object.entries(rule.oneOfs.entries() ?? {})) {
					if (files.uses.has(CHAIN_ID.USE.MINI_CSS_EXTRACT)) {
						sendCssThroughBackground(rule, name, CHAIN_ID);
					}
				}
			}
		},
	});
};

/** The app's Svelte config; an app may have none. */
async function svelteConfig(root: string): Promise<SvelteConfig> {
	const file = SVELTE_CONFIGS.map((name) => path.join(root, name)).find((each) => {
		return fs.existsSync(each);
	});
	if (file === undefined) return {};
	// With its time, a restarted dev server reads an edited file again.
	const url = `${pathToFileURL(file).href}?t=${fs.statSync(file).mtimeMs}`;
	// Boundary: Svelte's config file exports its options as the default.
	const { default: config } = (await import(url)) as { readonly default?: SvelteConfig };
	if (config === undefined) throw new Error(`${file} has no default export.`);
	return config;
}

/** The app's compiler options that the build sets to something else. */
function unfollowed(app: CompileOptions, fixed: CompileOptions): string[] {
	return Object.entries(fixed).flatMap(([name, value]) => {
		// Boundary: the names are of `CompileOptions`.
		const set: unknown = app[name as keyof CompileOptions];
		if (set === undefined || set === value || typeof set === "function") return [];
		return `svelte.config: compilerOptions.${name} is ${JSON.stringify(set)}, and Lynx apps are built with ${String(value)}.`;
	});
}

/**
 * Turns each of the app's entries into a script per thread, both from the same code, and a bundle.
 * Each script runs the binding's start-up first. Without an address for the app's files
 * (`output.assetPrefix`), a page finds them from where its own bundle is.
 */
function addPages(
	chain: RspackChain,
	hasAddress: boolean,
	pathsOf: (entryName: string) => PagePaths,
): Page[] {
	const entries = Object.entries(chain.entryPoints.entries() ?? {});
	chain.entryPoints.clear();

	return entries.map(([name, entry]) => {
		const imports = entry.values().flatMap((value) => {
			return typeof value === "string" || Array.isArray(value) ? value : (value.import ?? []);
		});
		const paths = pathsOf(name);
		const mainThreadEntry = mainThreadEntryOf(name);
		const mainThread = `${paths.scripts}/main-thread.js`;
		const background = `${paths.scripts}/background.js`;
		const toOutput = "../".repeat(paths.bundle.split("/").length - 1);
		const address = hasAddress ? {} : { publicPath: toOutput };

		chain.entry(mainThreadEntry).add({
			...address,
			layer: MAIN_THREAD_LAYER,
			import: [bindingFile("start-up.mts"), ...imports],
			filename: mainThread,
		});
		chain.entry(name).add({
			...address,
			layer: BACKGROUND_LAYER,
			import: [bindingFile("start-up.bts"), ...imports],
			filename: background,
		});
		chain.plugin(`${NAME}:bundle:${name}`).use(LynxTemplatePlugin, [
			{
				...LynxTemplatePlugin.defaultOptions,
				targetSdkVersion: TARGET_SDK_VERSION,
				chunks: [mainThreadEntry, name],
				filename: paths.bundle,
				intermediate: paths.scripts,
				lazyBundleFetcher: "FetchBundle",
				...(paths.lazyBundles === undefined ? {} : { lazyBundleFilename: paths.lazyBundles }),
			},
		]);
		return { mainThreadEntry, entry: name, mainThread, background };
	});
}

/** What each thread is built with: the app's options, with the `fixed` ones in their place. */
function threadBuilds(
	{ compilerOptions, preprocess }: SvelteConfig,
	fixed: CompileOptions,
	hmr: boolean,
): Record<"mainThread" | "background", ThreadBuild> {
	const mode = fixed.dev === true ? "development" : "production";
	const common = { ...compilerOptions, ...fixed };
	const async = compilerOptions?.experimental?.async === true;
	const files = {
		valueFrom: bindingFile("functions/main-thread-function"),
		bodiesFrom: bindingFile("functions/functions.mts"),
	};
	const mainThread = { ...files, isMainThread: true, isReplaceable: false };
	const background = { ...files, isMainThread: false, isReplaceable: hmr };
	return {
		mainThread: {
			layer: MAIN_THREAD_LAYER,
			// Without `browser`, Svelte resolves to its server runtime, which renders to markup.
			conditions: ["worker", "svelte", "lynx", "import", "require", mode],
			svelte: {
				preprocess,
				compilerOptions: { ...common, generate: "server", experimental: { async } },
				edit: (source, file) => {
					const edited = mainThreadFunctionsSource(source, file, mainThread);
					return typedValuesSource(edited, bindingFile("first-frame/typed-values"));
				},
				editCompiled: hmr ? runsAgain : undefined,
				importsCss: false,
				warn: false,
			},
			functions: mainThread,
		},
		background: {
			layer: BACKGROUND_LAYER,
			conditions: ["svelte-custom-renderer", "svelte", "lynx", "import", "require", mode],
			svelte: {
				preprocess,
				compilerOptions: {
					...common,
					generate: "client",
					hmr,
					experimental: { async, customRenderer: bindingFile("elements/renderer.bts") },
				},
				edit: (source, file) => {
					return bareAttributesSource(mainThreadFunctionsSource(source, file, background));
				},
				editCompiled: hmr ? replaceable : undefined,
				importsCss: true,
				warn: true,
				ignores: isMainThreadName,
			},
			functions: background,
		},
	};
}

/** Svelte takes the colon in `main-thread:ontap` for a mistaken directive. */
function isMainThreadName({ code, position }: Warning, source: string): boolean {
	if (code !== "attribute_illegal_colon" || position === undefined) return false;
	return source.startsWith("main-thread:", position[0]);
}

/**
 * Compiles the thread's components and modules with runes, lowers the components with `swc`, as
 * Rsbuild does the modules, and sets how the thread's imports resolve.
 */
function addThreadRules(
	chain: RspackChain,
	{ layer, conditions, svelte, functions }: ThreadBuild,
	swc: RspackChain.Use<unknown>,
): void {
	chain.module
		.rule(`${layer}:component`)
		.test(/\.svelte$/)
		.issuerLayer(layer)
		.use("swc")
		.loader(swc.get("loader"))
		.options(swc.get("options"))
		.end()
		.use("svelte")
		.loader(bindingFile("build/svelte-loader"))
		.options(svelte);
	chain.module
		.rule(`${layer}:module`)
		.test(/\.svelte(?:\.[^./\\]+)*\.[jt]s$/)
		.issuerLayer(layer)
		.use("svelte")
		.loader(bindingFile("build/svelte-loader"))
		.options(svelte);
	chain.module
		.rule(`${layer}:main-thread-functions`)
		.test(/\.[cm]?[jt]s$/)
		.issuerLayer(layer)
		.enforce("pre")
		.use("functions")
		.loader(bindingFile("build/main-thread-functions"))
		.options(functions);
	chain.module
		.rule(`${layer}:resolve`)
		.issuerLayer(layer)
		.resolve.conditionNames.merge([...conditions]);
}

/**
 * Sends the CSS of a rule's branch `name` through the background's script: the bundle has it once,
 * for both threads. The main thread needs only the class names of CSS modules.
 */
function sendCssThroughBackground(
	rule: RspackChain.Rule<unknown>,
	name: string,
	{ USE }: ChainIdentifier,
): void {
	const files = rule.oneOf(name);
	// Lightning CSS rewrites CSS for web browsers.
	files.uses.delete(USE.LIGHTNINGCSS);
	files.use("lynx-css").after(USE.CSS).loader(bindingFile("build/lynx-css"));
	files.use(USE.MINI_CSS_EXTRACT).loader(CssExtractRspackPlugin.loader);

	// A file that CSS imports goes through every loader after css-loader too.
	const importLoaders = files.uses.values().length - 2;
	// Boundary: Rsbuild always sets `modules`, but the chain leaves its options untyped.
	const options = files.use(USE.CSS).get("options") as { readonly modules: object };
	files.use(USE.CSS).options({ ...options, importLoaders });

	const names = rule.oneOf(`${MAIN_THREAD_LAYER}:modules`).before(name);
	names.issuerLayer(MAIN_THREAD_LAYER).test(/\.module\.\w+$/);
	for (const [id, use] of Object.entries(files.uses.entries() ?? {})) {
		if (id !== USE.MINI_CSS_EXTRACT) {
			names.use(id).loader(use.get("loader")).options(use.get("options"));
		}
	}
	const modules = { ...options.modules, exportOnlyLocals: true };
	names.use(USE.CSS).options({ ...options, importLoaders, modules });
	names.use("lynx-css").after(USE.CSS);
	rule
		.oneOf(MAIN_THREAD_LAYER)
		.before(name)
		.issuerLayer(MAIN_THREAD_LAYER)
		.exclude.add(/\.module\.\w+$/)
		.end()
		.type("asset/source")
		.sideEffects(false);
}

/**
 * Turns on what is off by default: `@media`, `@supports` and `@layer`, which Lynx's encoder drops;
 * gestures; and a listener for each phase of an event, where Lynx has one for all of them.
 */
function turnOnFeatures(compiler: Rspack.Compiler): void {
	compiler.hooks.thisCompilation.tap(NAME, (compilation) => {
		const { beforeEncode } = LynxTemplatePlugin.getLynxTemplatePluginHooks(compilation);
		beforeEncode.tap(NAME, (bundle) => {
			Object.assign(bundle.encodeData.sourceContent.config, {
				enableCSSRule: true,
				enableEventHandleRefactor: true,
				enableNewGesture: true,
			});
			return bundle;
		});
	});
}

/** Marks the main thread's scripts, which Lynx's plugins put in the bundle as its bytecode. */
function markMainThread(compiler: Rspack.Compiler, pages: readonly Page[]): void {
	const stage = compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL;
	compiler.hooks.thisCompilation.tap(NAME, (compilation) => {
		compilation.hooks.processAssets.tap({ name: NAME, stage }, () => {
			for (const { mainThread } of pages) {
				compilation.updateAsset(mainThread, (source) => source, { "lynx:main-thread": true });
			}
			for (const script of lazyMainThreadScripts(compilation)) {
				compilation.updateAsset(script, (source) => source, { "lynx:main-thread": true });
			}
		});
	});
}

/** The main thread's scripts of lazy bundles: of the chunks only an `import()` on that thread has. */
function lazyMainThreadScripts(compilation: Rspack.Compilation): string[] {
	const groups = compilation.chunkGroups.filter((group) => {
		return (
			!group.isInitial() && group.origins.every(({ module }) => module?.layer === MAIN_THREAD_LAYER)
		);
	});
	const chunks = new Set(groups.flatMap((group) => group.chunks));
	const files = [...chunks].flatMap((chunk) => [...chunk.files]);
	return files.filter((file) => file.endsWith(".js"));
}

/**
 * Makes the main-thread script of a lazy bundle a function that returns its chunk: Lynx gives what
 * the script comes to, and the bundler writes a chunk to `exports`. It comes after the minifier,
 * which would drop a function nobody calls, and before the source maps.
 */
function returnLazyChunks(compiler: Rspack.Compiler): void {
	const { Compilation, sources } = compiler.webpack;
	const stage = Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1;
	compiler.hooks.thisCompilation.tap(NAME, (compilation) => {
		compilation.hooks.processAssets.tap({ name: NAME, stage }, () => {
			for (const script of lazyMainThreadScripts(compilation)) {
				if (compilation.getAsset(script)?.info.hotModuleReplacement === true) continue;
				compilation.updateAsset(script, (source) => {
					const open = "(function () {\nconst exports = {};\n";
					return new sources.ConcatSource(open, source, "\nreturn exports;\n})");
				});
			}
		});
	});
}

/** Gives `start-up.bts.ts` the time the bundler lets a chunk take. */
function defineChunkLoadTimeout(compiler: Rspack.Compiler): void {
	const { chunkLoadTimeout = 120_000 } = compiler.options.output;
	new compiler.webpack.DefinePlugin({
		SOHEDRA_CHUNK_LOAD_TIMEOUT: String(chunkLoadTimeout),
	}).apply(compiler);
}

/** The path of the binding's file `name`: TypeScript in this repository, JavaScript when published. */
function bindingFile(name: string): string {
	const { dirname, filename } = import.meta;
	return path.join(dirname, "..", name + path.extname(filename));
}
