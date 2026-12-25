import type { Rspack } from "@rsbuild/core";

export interface SvelteGlobalsOptions {
	/** The file that has the thread's `EventTarget` and `structuredClone`. */
	readonly from: string;
}

/** Gives a file of Svelte's the two globals that Lynx lacks, which app code then doesn't see. */
export default function svelteGlobalsLoader(
	this: Rspack.LoaderContext<SvelteGlobalsOptions>,
	source: string,
	map?: string,
): void {
	const from = JSON.stringify(this.getOptions().from);
	// On the first line, so that every other keeps its number.
	this.callback(null, `import { EventTarget, structuredClone } from ${from}; ${source}`, map);
}
