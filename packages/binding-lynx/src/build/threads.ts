import path from "node:path";

import type { ChainIdentifier, Rspack, RspackChain } from "@rsbuild/core";
import type { CompileOptions } from "svelte/compiler";

import type { SvelteConfig } from "./app-config.ts";
import { replaceable, runsAgain } from "./hmr.ts";
import type { MainThreadFunctionsOptions } from "./loaders/main-thread-function-loader.ts";
import {
	isMainThreadName,
	mainThreadFunctionsSource,
} from "./loaders/main-thread-function-loader.ts";
import type { SvelteGlobalsOptions } from "./loaders/svelte-globals-loader.ts";
import type { SvelteLoaderOptions } from "./loaders/svelte-loader.ts";
import { bareAttributesSource, typedValuesSource } from "./transforms.ts";

const NAME = "sohedra:svelte-lynx";

/** The bundler's layer of each thread: it builds a module once per layer that reaches it. */
export const MAIN_THREAD_LAYER = "svelte:main-thread";
export const BACKGROUND_LAYER = "svelte:background";

/**
 * The files of Svelte's that read `EventTarget` and `structuredClone`: for `$state.snapshot`,
 * `$inspect` and an action's `update`.
 *
 * @workaround svelte-globals kind=lynx-gap delete-when="Lynx's threads have both, and Svelte leaves the page's elements as they are"
 */
const READS_GLOBALS =
	/[\\/]svelte[\\/]src[\\/]internal[\\/](?:client[\\/]runtime|shared[\\/]clone)\.js$/;

/** What a thread's copy of the app is built with. */
export interface ThreadBuild {
	readonly layer: string;
	/** The export conditions the thread resolves packages with. */
	readonly conditions: readonly string[];
	readonly svelte: SvelteLoaderOptions;
	readonly functions: MainThreadFunctionsOptions;
	/** The binding's file with the globals that Svelte reads and the thread lacks. */
	readonly svelteGlobals: string;
}

export type ThreadBuilds = Readonly<Record<"mainThread" | "background", ThreadBuild>>;

/** Modules that are built for one thread. */
export interface ThreadPart {
	/** The name of its rule. */
	readonly name: string;
	readonly build: ThreadBuild;
	/** Has the rule match the modules. */
	select(rule: RspackChain.Rule): void;
}

/** What Rsbuild gives a plugin to change the bundler's config with. */
interface Bundler {
	readonly CHAIN_ID: ChainIdentifier;
	readonly rspack: typeof Rspack.rspack;
	/** The app's folder. */
	readonly root: string;
}

/** Compiles the app's Svelte and main-thread functions, each part of it for its thread. */
export function compileForThreads(
	chain: RspackChain,
	parts: readonly ThreadPart[],
	{ CHAIN_ID, rspack, root }: Bundler,
): void {
	// Boundary: Rsbuild gives this loader SWC's options, which the chain leaves untyped.
	const swc = chain.module
		.rule(CHAIN_ID.RULE.JS)
		.oneOf(CHAIN_ID.ONE_OF.JS_MAIN)
		.use(CHAIN_ID.USE.SWC)
		.tap((options) => privateFieldsAsProperties(options as Rspack.SwcLoaderOptions));
	for (const part of parts) {
		addThreadRules(chain, part, swc);
	}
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
			request.context = root;
		},
	]);
}

/** What each thread is built with: the app's options, with the `fixed` ones in their place. */
export function threadBuilds(
	{ compilerOptions, preprocess }: SvelteConfig,
	fixed: CompileOptions,
	hmr: boolean,
): ThreadBuilds {
	const mode = fixed.dev === true ? "development" : "production";
	const common = { ...compilerOptions, ...fixed };
	const async = compilerOptions?.experimental?.async === true;
	const files = {
		valueFrom: bindingFile("shared/main-thread-function"),
		bodiesFrom: bindingFile("main-thread/functions/main-thread-function"),
	};
	const mainThread = { ...files, isMainThread: true, isReplaceable: false };
	const background = { ...files, isMainThread: false, isReplaceable: hmr };
	return {
		mainThread: {
			layer: MAIN_THREAD_LAYER,
			svelteGlobals: "main-thread/svelte-globals",
			// Without `browser`, Svelte resolves to its server runtime, which renders to markup.
			conditions: ["worker", "svelte", "lynx", "import", "require", mode],
			svelte: {
				preprocess,
				compilerOptions: { ...common, generate: "server", experimental: { async } },
				edit: (source, file) => {
					const edited = mainThreadFunctionsSource(source, file, mainThread);
					return typedValuesSource(edited, bindingFile("shared/markup-values"));
				},
				editCompiled: hmr ? runsAgain : undefined,
				importsCss: false,
				warn: false,
			},
			functions: mainThread,
		},
		background: {
			layer: BACKGROUND_LAYER,
			svelteGlobals: "background/svelte-globals",
			conditions: ["svelte-custom-renderer", "svelte", "lynx", "import", "require", mode],
			svelte: {
				preprocess,
				compilerOptions: {
					...common,
					generate: "client",
					hmr,
					experimental: { async, customRenderer: bindingFile("background/elements/renderer") },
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

/**
 * Has SWC make a private field a property that isn't enumerable. By default it is an entry of a
 * `WeakMap`, and PrimJS never frees one whose value leads to its key, as in each of Svelte's blocks.
 *
 * @workaround private-fields kind=lynx-bug upstream=https://github.com/lynx-family/primjs/issues/406 delete-when="the oldest Lynx a bundle runs on frees a `WeakMap` entry whose value leads to its key"
 */
function privateFieldsAsProperties(options: Rspack.SwcLoaderOptions): Rspack.SwcLoaderOptions {
	const { jsc } = options;
	const assumptions = { ...jsc?.assumptions, privateFieldsAsProperties: true };
	// The helpers number the properties: with a copy in each file, a class and the one it extends
	// could share a field.
	return { ...options, jsc: { ...jsc, assumptions, externalHelpers: true } };
}

/**
 * Compiles the thread's components and modules with runes, lowers the components with `swc`, as
 * Rsbuild does the modules, and sets how the thread's imports resolve.
 */
function addThreadRules(
	chain: RspackChain,
	{ name, build, select }: ThreadPart,
	swc: RspackChain.Use<unknown>,
): void {
	const { conditions, svelte, functions, svelteGlobals } = build;
	const rules = chain.module.rule(name);
	select(rules);
	rules
		.rule("component")
		.test(/\.svelte$/)
		.use("swc")
		.loader(swc.get("loader"))
		.options(swc.get("options"))
		.end()
		.use("svelte")
		.loader(bindingFile("build/loaders/svelte-loader"))
		.options(svelte);
	rules
		.rule("module")
		.test(/\.svelte(?:\.[^./\\]+)*\.[jt]s$/)
		.use("svelte")
		.loader(bindingFile("build/loaders/svelte-loader"))
		.options(svelte);
	rules
		.rule("main-thread-functions")
		.test(/\.[cm]?[jt]s$/)
		.enforce("pre")
		.use("functions")
		.loader(bindingFile("build/loaders/main-thread-function-loader"))
		.options(functions);
	rules
		.rule("svelte-globals")
		.test(READS_GLOBALS)
		.use("globals")
		.loader(bindingFile("build/loaders/svelte-globals-loader"))
		.options({ from: bindingFile(svelteGlobals) } satisfies SvelteGlobalsOptions);
	rules.resolve.conditionNames.merge([...conditions]);
}

/** The path of the binding's file `name`: TypeScript in this repository, JavaScript when published. */
export function bindingFile(name: string): string {
	const { dirname, filename } = import.meta;
	return path.join(dirname, "..", name + path.extname(filename));
}
