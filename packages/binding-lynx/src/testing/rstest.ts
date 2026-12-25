import path from "node:path";

import type { RsbuildPlugin } from "@rsbuild/core";
import type { ExtendConfig } from "@rstest/core";

import { svelteConfig } from "../build/app-config.ts";
import {
	BACKGROUND_LAYER,
	compileForThreads,
	MAIN_THREAD_LAYER,
	threadBuilds,
} from "../build/threads.ts";
import type { ThreadBuild, ThreadBuilds, ThreadPart } from "../build/threads.ts";
import { ON_MAIN_THREAD, withMainThreadCopy } from "./main-thread-copy.ts";
import type { ElementMatchers } from "./matchers.ts";

declare module "@rstest/core" {
	interface Assertion<T> extends ElementMatchers {}
}

const NAME = "sohedra:svelte-lynx:rstest";

const EXTENSION = path.extname(import.meta.filename);
const BINDING = path.resolve(import.meta.dirname, "..") + path.sep;

/**
 * Runs an app's tests in Rstest, on a fake Lynx with both threads in the test's process. The test
 * and what it imports are the background's copy, and `render` loads the main thread's.
 *
 * ```ts
 * export default defineConfig({ extends: svelteLynx() });
 * ```
 */
export function svelteLynx(): ExtendConfig {
	return {
		plugins: [plugin],
		setupFiles: [path.join(import.meta.dirname, `setup-rstest${EXTENSION}`)],
		// Node itself would load a dependency without the plugin, and once for both threads.
		output: { bundleDependencies: true },
	};
}

const plugin: RsbuildPlugin = {
	name: NAME,
	setup(api) {
		api.modifyBundlerChain(async (chain, { CHAIN_ID, rspack }) => {
			const root = api.context.rootPath;
			const fixed = { css: "external", dev: true, runes: true } as const;
			const threads = threadBuilds(await svelteConfig(root), fixed, false);
			compileForThreads(chain, partsOf(threads), { CHAIN_ID, rspack, root });
		});
	},
};

/**
 * Which modules are for which thread. A thread has files of its own in Svelte and the binding, so
 * one copy of those is enough, and of their state; everything else has a copy for each.
 */
function partsOf({ mainThread, background }: ThreadBuilds): ThreadPart[] {
	const forTests: ThreadBuild = {
		...background,
		svelte: {
			...background.svelte,
			importsCss: false,
			warn: false,
			editCompiled: withMainThreadCopy,
		},
	};
	return [
		{
			name: `${NAME}:background`,
			build: forTests,
			select(rule) {
				rule
					.issuerLayer({ not: [MAIN_THREAD_LAYER] })
					.resourceQuery({ not: [ON_MAIN_THREAD] })
					.layer(BACKGROUND_LAYER)
					.exclude.add(isShared);
			},
		},
		{
			name: `${NAME}:shared`,
			build: forTests,
			select(rule) {
				rule.test(isShared).layer(BACKGROUND_LAYER);
			},
		},
		{
			name: `${NAME}:first-of-main-thread`,
			build: mainThread,
			select(rule) {
				rule.resourceQuery(ON_MAIN_THREAD).layer(MAIN_THREAD_LAYER);
			},
		},
		{
			name: `${NAME}:main-thread`,
			build: mainThread,
			select(rule) {
				rule.issuerLayer(MAIN_THREAD_LAYER).exclude.add(isShared);
			},
		},
	];
}

function isShared(file: string): boolean {
	const isBinding = file.startsWith(BINDING) && !file.endsWith(".svelte");
	return isBinding || /[\\/]svelte[\\/]src[\\/]|[\\/]esm-env[\\/]/.test(file);
}
