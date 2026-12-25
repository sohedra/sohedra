import path from "node:path";

/** Marks the request for the main thread's copy of a module. */
export const MAIN_THREAD = "lynx-main-thread";
export const ON_MAIN_THREAD: RegExp = new RegExp(`[?&]${MAIN_THREAD}(?:&|$)`);

/** A component's code for the background, which also says how to load its copy for the main thread. */
export function withMainThreadCopy(code: string, name: string): string {
	const copies = path.join(import.meta.dirname, `copies${path.extname(import.meta.filename)}`);
	// After the component, whose lines its map is of.
	const link = [
		`import { hasMainThreadCopy as __sohedra_hasCopy } from ${JSON.stringify(copies)};`,
		`import __sohedra_self from ${JSON.stringify(`./${name}`)};`,
		`__sohedra_hasCopy(__sohedra_self, () => import(${JSON.stringify(`./${name}?${MAIN_THREAD}`)}));`,
	];
	return `${code}\n${link.join("\n")}\n`;
}
