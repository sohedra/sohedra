import nodeModule from "node:module";

// oxlint-disable-next-line no-restricted-imports -- this runs in the app, and shares its OpenTUI
import * as core from "@opentui/core";
import * as opentui from "@sohedra/svelte-opentui";
import * as renderer from "@sohedra/svelte-opentui/internal/renderer";
import * as svelte from "svelte";
import * as attachments from "svelte/attachments";
import * as easing from "svelte/easing";
import * as events from "svelte/events";
// @ts-expect-error -- Svelte gives its internal modules no types; compiled components import them.
import * as client from "svelte/internal/client";
import * as legacy from "svelte/legacy";
import * as motion from "svelte/motion";
import * as reactivity from "svelte/reactivity";
import * as svelteRenderer from "svelte/renderer";
import * as store from "svelte/store";

import { ownPackage } from "./packages.ts";

/** Modules by the name an import has, each as `import * as` gives it. */
export type RuntimeModules = Record<string, object>;

const MODULES: RuntimeModules = {
	"@opentui/core": core,
	"@sohedra/svelte-opentui": opentui,
	"@sohedra/svelte-opentui/internal/renderer": renderer,
	svelte,
	"svelte/attachments": attachments,
	"svelte/easing": easing,
	"svelte/events": events,
	"svelte/internal/client": client,
	"svelte/legacy": legacy,
	"svelte/motion": motion,
	"svelte/reactivity": reactivity,
	"svelte/renderer": svelteRenderer,
	"svelte/store": store,
};

type Switches = Record<string, () => Promise<unknown>>;

/**
 * Modules without exports, each of which turns something on in Svelte. A compiled component
 * imports those it needs, so they load when one does.
 */
const SWITCHES: Switches = {
	// @ts-expect-error -- As `svelte/internal/client`.
	"svelte/internal/disclose-version": () => import("svelte/internal/disclose-version"),
	// @ts-expect-error -- As above.
	"svelte/internal/flags/async": () => import("svelte/internal/flags/async"),
	// @ts-expect-error -- As above.
	"svelte/internal/flags/custom-renderer": () => import("svelte/internal/flags/custom-renderer"),
	// @ts-expect-error -- As above.
	"svelte/internal/flags/legacy": () => import("svelte/internal/flags/legacy"),
	// @ts-expect-error -- As above.
	"svelte/internal/flags/tracing": () => import("svelte/internal/flags/tracing"),
};

/** What is used of Bun's plugins, which Node's types don't declare. */
interface BunRuntime {
	plugin(plugin: {
		name: string;
		setup(build: {
			module(name: string, load: () => SharedModule | Promise<SharedModule>): unknown;
		}): void;
	}): void;
}

interface SharedModule {
	exports: object;
	loader: "object";
}

/**
 * Gives plugins that a bundled app loads at run time the app's own Svelte, binding and OpenTUI, and
 * `additional` modules by the names they import. A bundle holds its modules without their names, so
 * a plugin would load copies, and a component of another copy of Svelte can't be shown. Call it
 * before the first plugin is loaded. Import the loader too if plugins bring `.svelte` files.
 *
 * ```ts
 * import "@sohedra/svelte-opentui/bun"; // on Node.js: "@sohedra/svelte-opentui/node"
 * import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";
 *
 * shareRuntimeModules();
 * const plugin = await import(pathOfPlugin);
 * ```
 *
 * In an app that runs from its files the loader does this, and the call only adds `additional`: so
 * one entry file does for both.
 */
export function shareRuntimeModules(additional: RuntimeModules = {}): void {
	const isBundled = ownPackage() === null;
	const modules = new Map(Object.entries(isBundled ? { ...MODULES, ...additional } : additional));
	const switches = isBundled ? SWITCHES : {};
	// Boundary: `Bun` is there on Bun only, and Node's types don't know it.
	const { Bun: bun } = globalThis as unknown as { Bun?: BunRuntime };
	if (bun === undefined) {
		shareOnNode(modules, switches);
		return;
	}
	bun.plugin({
		name: "@sohedra/svelte-opentui/runtime-modules",
		setup(build) {
			for (const [name, exports] of modules) {
				build.module(name, () => ({ exports, loader: "object" }));
			}
			for (const [name, load] of Object.entries(switches)) {
				build.module(name, async () => {
					await load();
					return { exports: {}, loader: "object" };
				});
			}
		},
	});
}

/** What is shared on Node.js; null before the first call, which registers the hooks. */
let sharedOnNode: Map<string, object> | null = null;

/** The scheme of the shared modules' URLs on Node.js. */
const SCHEME = "opentui-host:";

/** Where the text of a shared module, which is a module of its own, finds what it stands for. */
const HOST = "@sohedra/svelte-opentui runtime modules";

function shareOnNode(added: ReadonlyMap<string, object>, switches: Switches): void {
	if (sharedOnNode !== null) {
		for (const [name, exports] of added) {
			sharedOnNode.set(name, exports);
		}
		return;
	}
	const modules = new Map(added);
	sharedOnNode = modules;
	Object.assign(globalThis, { [HOST]: { modules, switches } });
	const host = `globalThis[${JSON.stringify(HOST)}]`;
	nodeModule.registerHooks({
		resolve(specifier, context, nextResolve) {
			if (!modules.has(specifier) && !Object.hasOwn(switches, specifier)) {
				return nextResolve(specifier, context);
			}
			return { url: SCHEME + specifier, format: "module", shortCircuit: true };
		},
		load(url, context, nextLoad) {
			if (!url.startsWith(SCHEME)) return nextLoad(url, context);
			const name = url.slice(SCHEME.length);
			const exports = modules.get(name);
			const source =
				exports === undefined
					? `await ${host}.switches[${JSON.stringify(name)}]();`
					: sourceOf(`${host}.modules.get(${JSON.stringify(name)})`, Object.keys(exports));
			return { format: "module", source, shortCircuit: true };
		},
	});
}

/** A module with the exports `names` of the object `from`. A name can be a keyword, such as `if`. */
function sourceOf(from: string, names: string[]): string {
	const lines = names.map((name, index) => {
		const key = JSON.stringify(name);
		return `const export${index} = shared[${key}];\nexport { export${index} as ${key} };`;
	});
	return [`const shared = ${from};`, ...lines].join("\n");
}
