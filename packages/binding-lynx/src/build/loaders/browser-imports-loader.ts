import type { Rspack } from "@rsbuild/core";

/** Svelte's module that reads the browser's `window`. */
export const WINDOW_MODULE: RegExp = /[\\/]svelte[\\/]src[\\/]reactivity[\\/]window[\\/]index\.js$/;

const IMPORTS_MEDIA_QUERY =
	/^\s*import\s*\{[^}]*\bMediaQuery\b[^}]*\}\s*from\s*["']svelte\/reactivity["']/m;

/** Says at build time what of Svelte's needs a browser: on a phone the page would break or be wrong. */
export default function browserImportsLoader(
	this: Rspack.LoaderContext,
	source: string,
	map?: string,
): void {
	if (WINDOW_MODULE.test(this.resourcePath)) {
		throw new Error(
			"svelte/reactivity/window needs a browser's window, which Lynx doesn't have. For the page's size, import innerWidth and innerHeight from @sohedra/svelte-lynx.",
		);
	}
	if (IMPORTS_MEDIA_QUERY.test(source)) {
		this.emitWarning(
			new Error(
				"MediaQuery always gives its fallback on Lynx, which has no matchMedia. Use @media in CSS, or innerWidth and innerHeight from @sohedra/svelte-lynx.",
			),
		);
	}
	this.callback(null, source, map);
}
