import { fileURLToPath } from "node:url";

import type { RspackChain, Rspack } from "@rsbuild/core";

/** The name of a page's main-thread script to the bundler, from the page's. */
// Not in the plugin, which gives it: `HMR_SCRIPTS` below knows its ending too.
export function mainThreadEntryOf(name: string): string {
	return `${name}__main-thread`;
}

/**
 * The scripts of changed modules, which the background of a running page loads from the dev server.
 * The main thread's, beside them, run as they are: `main-thread/hmr.ts`.
 */
export const HMR_SCRIPTS: RegExp = /(?<!__main-thread\.\w+)\.hot-update\.js$/;

/**
 * How Svelte makes a component replaceable. It writes this for Vite.
 *
 * @workaround svelte-hot-reload kind=svelte-gap delete-when="Svelte's compiler writes hot reload code for Rspack"
 */
const SVELTE_HMR =
	/if \(import\.meta\.hot\) \{(\s*([\w$]+) = \$\.hmr\(\2\);\s*)import\.meta\.hot\.accept\(/;

/**
 * Connects a page's background to the dev server. `client` is the binding's half, for a page that
 * gets hot updates.
 */
export function addDevClient(
	chain: RspackChain,
	{
		entry,
		layer,
		client,
	}: { readonly entry: string; readonly layer: string; readonly client: string | null },
): void {
	// Lynx's plugin resolves both to its own. The first reads what `client` sets.
	if (client !== null) {
		chain.entry(entry).prepend({ layer, import: "@rspack/core/hot/dev-server" });
		chain.entry(entry).prepend({ layer, import: client });
	}
	chain.entry(entry).prepend({ layer, import: "@lynx-js/webpack-dev-transport/client" });
}

/**
 * Declares what the binding's halves set for Lynx's dev client, and what installs a lazy bundle (`C`),
 * which an edit may bring. Rspack gives each module of a page
 * with hot updates a `require` of its own, which shares only what is there before the modules run.
 */
export function declareHmrHooks(compiler: Rspack.Compiler): void {
	const { RuntimeModule } = compiler.webpack;
	class HmrHooks extends RuntimeModule {
		constructor() {
			super("sohedra HMR hooks");
		}

		override generate(): string {
			const names = ["lynxHMR", "lynxHMRLoad", "C"];
			return names.map((name) => `__webpack_require__.${name} = undefined;`).join("\n");
		}
	}
	compiler.hooks.thisCompilation.tap("sohedra:hmr", (compilation) => {
		compilation.hooks.additionalTreeRuntimeRequirements.tap("sohedra:hmr", (chunk) => {
			compilation.addRuntimeModule(chunk, new HmrHooks());
		});
	});
}

/** Has a page's main thread take edited CSS, and edited modules with `client`, the binding's half. */
export function addMainThreadClient(
	chain: RspackChain,
	{
		entry,
		layer,
		client,
	}: { readonly entry: string; readonly layer: string; readonly client: string },
): void {
	const css = "@lynx-js/css-extract-webpack-plugin/runtime/hotModuleReplacement.lepus.cjs";
	chain.entry(entry).prepend({ layer, import: fileURLToPath(import.meta.resolve(css)) });
	chain.entry(entry).prepend({ layer, import: client });
}

/**
 * Makes a compiled component replace itself in a running page. Vite gives the old module the new
 * one; Rspack runs the new one instead, so the old one leaves its update function for it to call.
 */
export function replaceable(component: string): string {
	let name = "";
	const linked = component.replace(SVELTE_HMR, (_, wrap: string, found: string) => {
		name = found;
		return `if (import.meta.webpackHot) {${wrap}$$accept(`;
	});
	if (name === "") throw new Error("Svelte's hot reload code isn't the one this version knows.");

	return `${linked}
function $$accept(update) {
	import.meta.webpackHot.accept();
	import.meta.webpackHot.dispose((data) => {
		data.update = update;
	});
}
import.meta.webpackHot?.data?.update?.({ default: ${name} });
`;
}

/**
 * Makes a component's copy for the main thread run again when it, or a module it imports, changes.
 * That defines its main-thread functions anew. What it draws stays: the background owns the page.
 */
export function runsAgain(component: string): string {
	return `${component}\nimport.meta.webpackHot?.accept();\n`;
}
