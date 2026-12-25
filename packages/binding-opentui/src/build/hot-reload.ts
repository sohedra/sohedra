import { readFileSync, watch } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inspect } from "node:util";

import { warnOnce } from "../shared/index.ts";
import { withSwap } from "./component-swap.ts";
import { isInPackage } from "./packages.ts";

/** An editor saves a file in more than one step; the steps come within this time. */
const SAVE_MS = 20;
/** `watch` begins some time after it is called and does not say when; it is well within this. */
const WATCH_BEGINS_MS = 1000;

const IS_BUN = process.versions["bun"] !== undefined;
/** `bun --hot` runs the app again when a file changes that is not Svelte's. */
export const RUNS_AGAIN: boolean = IS_BUN && process.execArgv.includes("--hot");

/** What an import can load, unlike an editor's own files. */
const CODE_FILE = /\.(svelte|json|[cm]?[jt]s)$/;

type Module = Record<string, unknown>;

/** Shows the component of another version's module in the app, and tells whether it started. */
type Accept = (module: Module) => Promise<boolean>;

/** A file of the app that was loaded, or that failed to. */
interface WatchedFile {
	/** Its text when it was last loaded. */
	source: string;
	/** Null for what is no component, and for one that never ran. */
	accept: Accept | null;
	version: number;
	/** The app still has the version before: this one or a file it imports has a mistake. */
	hasFailed: boolean;
}

const files = new Map<string, WatchedFile>();
const folders = new Set<string>();
/** Files that are not Svelte's: Bun tells no plugin of these. */
const loadedByBun = new Set<string>();
const saving = new Map<string, NodeJS.Timeout>();
/** Settles when the updates so far are done: one at a time, since they load each other's files. */
let updates: Promise<void> = Promise.resolve();

/** Where a component finds `acceptUpdates` of the loader, which may be in another copy of this file. */
const HOST = "@sohedra/svelte-opentui hot reload";

/**
 * The code of a component compiled with `hmr`, for a runtime without `import.meta.hot`: the
 * component is swapped when its file changes. `id` is the path it was imported by.
 */
export function withHotReload(
	code: string,
	{ filename, id }: { filename: string; id: string },
): string {
	Object.assign(globalThis, { [HOST]: acceptUpdates });
	const isUpdate = id.includes("?hot=");
	return withSwap(code, {
		condition: "{",
		accept: `globalThis[${JSON.stringify(HOST)}](${JSON.stringify({ filename, isUpdate })}, `,
	});
}

/** Keeps what swaps a component that was loaded. An update is shown by the version it replaces. */
function acceptUpdates(
	{ filename, isUpdate }: { filename: string; isUpdate: boolean },
	accept: Accept,
): void {
	const file = files.get(filename);
	if (file === undefined || isUpdate) return;
	file.accept = accept;
	watchLoadedByBun();
}

/** Watches a file of the app from before it is loaded: one with a mistake is waited for too. */
export function watchFile(filename: string, source: string): void {
	const file = files.get(filename);
	if (file !== undefined) {
		file.source = source;
		return;
	}
	files.set(filename, { source, accept: null, version: 0, hasFailed: false });
	watchFolder(path.dirname(filename));
}

/** Watches a folder, since an editor may replace a file, which ends a watch on the file itself. */
function watchFolder(folder: string): void {
	if (folders.has(folder)) return;
	folders.add(folder);
	watch(folder, { persistent: false }, (_event, name) => {
		const filename = path.join(folder, name ?? "");
		if (CODE_FILE.test(filename)) {
			saved(filename);
		}
	});
	const lookAgain = (): void => {
		for (const [filename, { source }] of files) {
			if (path.dirname(filename) === folder && textOf(filename) !== source) {
				saved(filename);
			}
		}
	};
	setTimeout(lookAgain, WATCH_BEGINS_MS).unref();
}

/** Watches what Bun has loaded so far. */
function watchLoadedByBun(): void {
	if (!IS_BUN || RUNS_AGAIN) return;
	for (const filename of Object.keys(createRequire(import.meta.url).cache)) {
		// A module the plugin gave by its name is there under that name.
		const isOfApp = path.isAbsolute(filename) && !isInPackage(filename);
		if (isOfApp && !loadedByBun.has(filename)) {
			loadedByBun.add(filename);
			watchFolder(path.dirname(filename));
		}
	}
}

/** The text of a file; null while it is gone. If it comes back, that is a change of its own. */
function textOf(filename: string): string | null {
	try {
		return readFileSync(filename, "utf8");
	} catch {
		return null;
	}
}

function saved(filename: string): void {
	clearTimeout(saving.get(filename));
	const timer = setTimeout(() => {
		saving.delete(filename);
		updates = updates.then(() => update(filename));
	}, SAVE_MS);
	saving.set(filename, timer);
}

async function update(filename: string): Promise<void> {
	const file = files.get(filename);
	const source = textOf(filename);
	if (source === null || (source === file?.source && !file.hasFailed)) return;
	if (file !== undefined) {
		file.source = source;
	}
	if (file?.accept) {
		await swap(filename, file, file.accept);
	}
	const isFixed = await retryFailed(filename);

	watchLoadedByBun();
	const isLoaded = file !== undefined || loadedByBun.has(filename);
	if (isLoaded && !filename.endsWith(".svelte") && !isFixed) {
		warnOnce("restart_needed", { file: filename });
	}
}

/** Swaps the components that failed, which may have waited for `changed`; true when that did it. */
async function retryFailed(changed: string): Promise<boolean> {
	const waiting = [...files].filter(([name, { hasFailed }]) => hasFailed && name !== changed);
	const wasLoaded = files.has(changed) || loadedByBun.has(changed);
	if (IS_BUN && waiting.length > 0 && !wasLoaded) {
		// Bun keeps the mistake of a file it could not read.
		delete createRequire(import.meta.url).cache[changed];
	}
	for (const [name, file] of waiting) {
		if (file.accept !== null) {
			await swap(name, file, file.accept);
		}
	}
	return waiting.length > 0 && waiting.every(([, { hasFailed }]) => !hasFailed);
}

async function swap(filename: string, file: WatchedFile, accept: Accept): Promise<void> {
	file.version++;
	// Bun drops the query of a `file:` URL, and with it the difference to the version it has.
	const address = IS_BUN ? filename : pathToFileURL(filename).href;
	try {
		// Boundary: an import by address has no types.
		const next = (await import(`${address}?hot=${file.version}`)) as Module;
		file.hasFailed = !(await accept(next));
		const imported = (await import(address)) as Module;
		if (!file.hasFailed && hasOtherExports(imported, next)) {
			warnOnce("exports_not_swapped", { file: filename });
		}
	} catch (error) {
		// A mistake in the new version: the app goes on with the one it has.
		file.hasFailed = true;
		console.error(error);
	}
	if (file.accept !== null && file.accept !== accept) {
		// `bun --hot` has run the app again meanwhile, maybe with the text before.
		await swap(filename, file, file.accept);
	}
}

/** Whether a `<script module>` exports something else than in the module that other files have. */
function hasOtherExports(imported: Module, next: Module): boolean {
	const names = new Set([...Object.keys(imported), ...Object.keys(next)]);
	names.delete("default");
	return [...names].some((name) => textOfExport(imported[name]) !== textOfExport(next[name]));
}

function textOfExport(value: unknown): string {
	return typeof value === "function" ? String(value) : inspect(value);
}
