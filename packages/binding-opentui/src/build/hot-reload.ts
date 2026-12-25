import { readFileSync, watch } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { sohedraError, warnOnce } from "../shared/index.ts";
import { isInPackage } from "./packages.ts";

/**
 * How Svelte ends a component compiled with `hmr`: for Vite, whose modules have `import.meta.hot`.
 *
 * @workaround hot-reload-footer kind=svelte-internal delete-when="Node.js and Bun give a plugin's module import.meta.hot, or Svelte lets a host name its own accept function"
 */
const VITE_CONDITION = "if (import.meta.hot) {";
const VITE_ACCEPT = "import.meta.hot.accept(";
const SVELTE_WRAP = "$.hmr(";

/** An editor saves a file in more than one step; the steps come within this time. */
const SAVE_MS = 20;

/** A component's function, as Svelte calls it. */
type Start = (anchor: unknown, props: unknown) => unknown;

/** The version of a component that runs. */
interface RunningVersion {
	component: Start;
	/** Hands its place in the app over to the component of another version's module. */
	accept(module: { default: Start }): void;
	/** That of the app's Svelte: here, before the loader works, an import would get another build. */
	flushSync(): void;
}

/** A file of the app that was loaded, or that failed to. */
interface WatchedFile {
	/** Its text when it was last loaded. */
	source: string;
	/** Null for what is no component, and for one that never ran. */
	running: RunningVersion | null;
	version: number;
	/** What the new version throws while it is started; null when none is. */
	startErrors: unknown[] | null;
	/** The app still has the version before: this one or a file it imports has a mistake. */
	hasFailed: boolean;
	saving: NodeJS.Timeout | undefined;
}

const files = new Map<string, WatchedFile>();
const folders = new Set<string>();
/** Files that are not Svelte's: Bun tells no plugin of these. */
const loadedByBun = new Set<string>();
/** Settles when the updates so far are done: one at a time, since they load each other's files. */
let updates: Promise<void> = Promise.resolve();

/**
 * The code of a component compiled with `hmr`, for a runtime without `import.meta.hot`: the
 * component is swapped by `acceptUpdates` when its file changes.
 */
export function withHotReload(code: string, filename: string): string {
	const start = code.lastIndexOf(VITE_CONDITION);
	const footer = code.slice(start);
	const missing = [VITE_CONDITION, SVELTE_WRAP, VITE_ACCEPT].find((part) => !footer.includes(part));
	if (missing !== undefined) throw sohedraError("hot_reload_code", { missing });
	const [, component] = footer.slice(footer.indexOf(SVELTE_WRAP)).split(/[()]/);
	const name = JSON.stringify(filename);
	const ownFooter = footer
		.replace(VITE_CONDITION, "{")
		.replace(`${SVELTE_WRAP}${component})`, () => `$.hmr($$guardStart(${name}, ${component}))`)
		.replace(
			VITE_ACCEPT,
			() => `$$acceptUpdates(${name}, { component: ${component}, flushSync: $$flushSync }, `,
		);
	// An import is hoisted from anywhere: at the end it moves no line of the source map.
	const imports = [
		'import { flushSync as $$flushSync } from "svelte";',
		`import { acceptUpdates as $$acceptUpdates, guardStart as $$guardStart } from ${JSON.stringify(import.meta.url)};`,
	];
	return `${code.slice(0, start)}${ownFooter}\n${imports.join("\n")}`;
}

/** Keeps what `swap` needs of a component that was loaded. */
export function acceptUpdates(
	filename: string,
	version: Omit<RunningVersion, "accept">,
	accept: RunningVersion["accept"],
): void {
	const file = files.get(filename);
	// `bun --hot` runs the app again with another copy of this file, which watches nothing.
	if (file === undefined) return;
	file.running = { ...version, accept };
	watchLoadedByBun();
}

/**
 * The component with its errors kept from the app while `swap` starts it. A boundary would take one
 * and what is in it off the screen: the app's own ends the app.
 */
export function guardStart(filename: string, component: Start): Start {
	const guarded: Start = (anchor, props) => {
		const errors = files.get(filename)?.startErrors ?? null;
		if (errors === null) return component(anchor, props);
		try {
			return component(anchor, props);
		} catch (error) {
			errors.push(error);
			return undefined;
		}
	};
	// Svelte writes the file's name on its components.
	return Object.assign(guarded, component);
}

/** Watches a file of the app from before it is loaded: one with a mistake is waited for too. */
export function watchFile(filename: string, source: string): void {
	const file = files.get(filename);
	if (file !== undefined) {
		file.source = source;
		return;
	}
	files.set(filename, {
		source,
		running: null,
		version: 0,
		startErrors: null,
		hasFailed: false,
		saving: undefined,
	});
	watchFolder(path.dirname(filename));
}

/** Watches a folder, since an editor may replace a file, which ends a watch on the file itself. */
function watchFolder(folder: string): void {
	if (folders.has(folder)) return;
	folders.add(folder);
	watch(folder, { persistent: false }, (_event, name) => {
		const filename = path.join(folder, name ?? "");
		const file = files.get(filename);
		if (file === undefined) {
			watchLoadedByBun();
			if (loadedByBun.has(filename)) {
				warnOnce("restart_needed", { file: filename });
			}
			return;
		}
		clearTimeout(file.saving);
		file.saving = setTimeout(() => {
			updates = updates.then(() => update(filename, file));
		}, SAVE_MS);
	});
}

/** Watches what Bun has loaded so far. `bun --hot` runs the app again when such a file changes. */
function watchLoadedByBun(): void {
	if (process.versions["bun"] === undefined) return;
	for (const filename of Object.keys(createRequire(import.meta.url).cache)) {
		// A module the plugin gave by its name is there under that name.
		const isOfApp = path.isAbsolute(filename) && !isInPackage(filename);
		if (isOfApp && !loadedByBun.has(filename)) {
			loadedByBun.add(filename);
			watchFolder(path.dirname(filename));
		}
	}
}

async function update(filename: string, file: WatchedFile): Promise<void> {
	let source: string;
	try {
		source = readFileSync(filename, "utf8");
	} catch {
		// The file is gone. If it comes back, that is a change of its own.
		return;
	}
	if (source === file.source && !file.hasFailed) return;
	file.source = source;
	if (!filename.endsWith(".svelte")) {
		warnOnce("restart_needed", { file: filename });
		return;
	}
	if (file.running !== null) {
		await swap(filename, file, file.running);
	}
	// A component that failed may have waited for this file.
	for (const [otherName, other] of files) {
		if (other.hasFailed && other !== file && other.running !== null) {
			await swap(otherName, other, other.running);
		}
	}
}

async function swap(filename: string, file: WatchedFile, running: RunningVersion): Promise<void> {
	file.version++;
	// Bun drops the query of a `file:` URL, and with it the difference to the version it has.
	const address = process.versions["bun"] ? filename : pathToFileURL(filename).href;
	try {
		// Boundary: the module of a component has it as its default export.
		const module = (await import(`${address}?hot=${file.version}`)) as { default: Start };
		if (file.running === running) {
			// `bun --hot` has run the app again, and the module belongs to that run, with its own copies
			// of this file and of Svelte. Two of these don't share a component.
			warnOnce("restart_needed", { file: filename });
			return;
		}
		start(module, file, running);
		file.hasFailed = false;
	} catch (error) {
		// A mistake in the new version: the app goes on with the one it has.
		file.running = running;
		file.hasFailed = true;
		console.error(error);
	}
}

/** Starts the new version of a component. When that throws, the one before is started again. */
function start(module: { default: Start }, file: WatchedFile, running: RunningVersion): void {
	const errors: unknown[] = [];
	file.startErrors = errors;
	try {
		running.accept(module);
		running.flushSync();
	} finally {
		file.startErrors = null;
	}
	if (errors.length === 0) return;
	running.accept({ default: running.component });
	running.flushSync();
	throw errors[0];
}
