import path from "node:path";

import { rspack } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { compile, compileModule, preprocess } from "svelte/compiler";
import { createIdResolver, defaultServerConditions, transformWithOxc } from "vite";
import type { Plugin } from "vite";

import { svelteConfig } from "../build/app-config.ts";
import { mainThreadFunctionsModuleSource } from "../build/loaders/main-thread-function-loader.ts";
import { threadBuilds } from "../build/threads.ts";
import type { ThreadBuild } from "../build/threads.ts";
import { MAIN_THREAD, ON_MAIN_THREAD, withMainThreadCopy } from "./main-thread-copy.ts";
import type { ElementMatchers } from "./matchers.ts";

declare module "vitest" {
	interface Matchers<R, T> extends ElementMatchers<R> {}
}

const { OriginalSource } = rspack.sources;

const SCRIPT = /\.[cm]?[jt]s$/;
const COMPONENT = /\.svelte$/;
/** Each thread has files of its own in these, which its export condition picks. */
const BY_CONDITION = /^(?:svelte|esm-env|@sohedra\/svelte-lynx)(?:\/|$)/;

const PACKAGE = path.resolve(import.meta.dirname, "../..") + path.sep;

/**
 * Runs an app's tests in Vitest, on a fake Lynx with both threads in the test's process. A component
 * is compiled for each thread as the build does it: the test and what it imports are the
 * background's copy, and `render` loads the main thread's.
 */
export function svelteLynx(): Plugin {
	let root = "";
	let threads: ReturnType<typeof threadBuilds>;
	let resolvers: Record<"mainThread" | "background", ReturnType<typeof createIdResolver>>;

	const threadOf = (id: string): ThreadBuild => {
		return ON_MAIN_THREAD.test(id) ? threads.mainThread : threads.background;
	};

	return {
		name: "sohedra:svelte-lynx:vitest",
		enforce: "pre",

		config() {
			return {
				ssr: { resolve: { conditions: ["svelte", "lynx", ...defaultServerConditions] } },
				test: {
					setupFiles: [
						path.join(import.meta.dirname, `setup-vitest${path.extname(import.meta.filename)}`),
					],
					// Node itself would load a dependency without the plugin, and once for both threads.
					server: { deps: { inline: true } },
				},
			};
		},

		async configResolved(config) {
			({ root } = config);
			const fixed = { css: "external", dev: true, runes: true } as const;
			threads = threadBuilds(await svelteConfig(root), fixed, false);
			const resolver = ({ conditions }: ThreadBuild): ReturnType<typeof createIdResolver> => {
				const all = [...conditions, "module", "node"];
				return createIdResolver(config, { conditions: all, externalConditions: all });
			};
			resolvers = {
				mainThread: resolver(threads.mainThread),
				background: resolver(threads.background),
			};
		},

		async resolveId(source, importer, options) {
			if (importer === undefined || importer.startsWith("\0")) return null;
			const isMainThreads = ON_MAIN_THREAD.test(importer);
			const from = withoutQuery(importer);
			if (BY_CONDITION.test(source)) {
				const resolve = isMainThreads ? resolvers.mainThread : resolvers.background;
				// Svelte keeps state in its modules, so every package gets the app's copy of it.
				const isFromSvelte = /[\\/]svelte[\\/]src[\\/]/.test(from);
				const asker = isFromSvelte ? from : path.join(root, "package.json");
				return (await resolve(this.environment, source, asker)) ?? null;
			}
			if (!isMainThreads) return null;
			const found = await this.resolve(source, from, { ...options, skipSelf: true });
			if (found === null || found.external !== false) return found;
			const file = withoutQuery(found.id);
			// A thread's files in the package are its own already; only its components have two copies.
			const isOwn = isInPackage(file) && !COMPONENT.test(file);
			if (isOwn || !path.isAbsolute(file) || !(SCRIPT.test(file) || COMPONENT.test(file))) {
				return found;
			}
			return { ...found, id: `${file}?${MAIN_THREAD}` };
		},

		async transform(code, id) {
			const file = withoutQuery(id);
			if (COMPONENT.test(file)) return component(code, file, id);
			if (!SCRIPT.test(file)) return null;
			const thread = threadOf(id);
			const source = new OriginalSource(code, path.basename(file));
			const edited = isInPackage(file)
				? source
				: mainThreadFunctionsModuleSource(source, path.relative(root, file), thread.functions);
			if (!isRunesModule(file)) return edited === source ? null : result(edited);
			const { code: script } = await transformWithOxc(textOf(edited), file, {
				lang: file.endsWith("ts") ? "ts" : "js",
				typescript: { onlyRemoveTypeImports: true },
			});
			const { js } = compileModule(script, { ...thread.svelte.compilerOptions, filename: file });
			return { code: js.code, map: null };
		},
	};

	async function component(
		code: string,
		file: string,
		id: string,
	): Promise<{ code: string; map: string | null }> {
		const { svelte } = threadOf(id);
		const { code: script } = await preprocess(code, svelte.preprocess ?? [], { filename: file });
		const source = new OriginalSource(script, path.basename(file));
		const edited = svelte.edit?.(source, path.relative(root, file)) ?? source;
		const { js } = compile(textOf(edited), {
			...svelte.compilerOptions,
			filename: file,
			...sourcemapOf(edited),
		});
		const map = js.map.toString();
		if (ON_MAIN_THREAD.test(id)) return { code: js.code, map };
		return { code: withMainThreadCopy(js.code, path.basename(file)), map };
	}
}

function isInPackage(file: string): boolean {
	return file.startsWith(PACKAGE);
}

function withoutQuery(id: string): string {
	return id.split(/[?#]/, 1)[0] ?? id;
}

/** Whether `file` is a module with runes: `count.svelte.ts`, `count.svelte.test.ts`. */
function isRunesModule(file: string): boolean {
	return /\.[jt]s$/.test(file) && path.basename(file).includes(".svelte.");
}

function sourcemapOf(source: Rspack.sources.Source): { sourcemap?: object } {
	const map = source.map();
	return map === null ? {} : { sourcemap: map };
}

function textOf(source: Rspack.sources.Source): string {
	return source.source().toString();
}

function result(source: Rspack.sources.Source): { code: string; map: string } {
	return { code: textOf(source), map: JSON.stringify(source.map()) };
}
