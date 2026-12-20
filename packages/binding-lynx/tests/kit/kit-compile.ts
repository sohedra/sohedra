import "svelte/internal/flags/custom-renderer";
import { rspack } from "@rsbuild/core";
import * as svelte from "svelte";
import type { Component } from "svelte";
import { compile } from "svelte/compiler";
import * as events from "svelte/events";
import * as client from "svelte/internal/client";
import * as server from "svelte/internal/server";

import * as svelteServer from "../../node_modules/svelte/src/index-server.js";
// `svelte` resolves to its client entry here; the server copy gets the server one, by path.
import {
	disable_async_mode_flag,
	enable_async_mode_flag,
} from "../../node_modules/svelte/src/internal/flags/index.js";
import { bareAttributesSource, typedValuesSource } from "../../src/build/attributes.ts";
import { mainThreadFunctionsSource } from "../../src/build/main-thread-functions.ts";
import renderer from "../../src/elements/renderer.bts.ts";
import * as typedValues from "../../src/first-frame/typed-values.ts";
import * as background from "../../src/functions/functions.bts.ts";
import * as mainThread from "../../src/functions/functions.mts.ts";
import * as functionValue from "../../src/functions/main-thread-function.ts";
import * as gestures from "../../src/gestures/gestures.ts";
import * as backgroundPage from "../../src/page/page.bts.ts";
import * as mainThreadPage from "../../src/page/page.mts.ts";

/** Components as Svelte source by file name; each may import the others as `./<name>`. */
export type SourceFiles = Readonly<Record<string, string>>;

type Copy = "client" | "server";

export interface CompileOptions {
	/** Compiles with Svelte's experimental async: `await` in markup and in `$derived`. Run the page in `inAsyncMode`. */
	readonly async?: boolean;
	/** Edits both copies' source as the binding's build does. */
	readonly asBuilt?: boolean;
}

const RENDERER = "$renderer";
const TYPED_VALUES = "$typed-values";
const FUNCTION_VALUE = "$function-value";
const FUNCTION_BODIES = "$function-bodies";

/**
 * Runs a compiled module with its imports taken from `modules`: the copies share the runtime the
 * tests already loaded, which a fresh `import()` of a written file would load a second time.
 */
function run(name: string, code: string, modules: ReadonlyMap<string, unknown>): Component {
	// A recursive component imports itself, and its function gets another name.
	const declared = /^export default function (\w+)\(/m.exec(code)?.[1] ?? name;
	const body = code
		.replaceAll(/^import ['"]svelte\/internal\/[^'"]+['"];$/gm, "")
		.replaceAll(
			new RegExp(`^import ${name} from ['"]\\./${name}\\.svelte['"];$`, "gm"),
			`const ${name} = ${declared};`,
		)
		.replaceAll(
			/^import \{([^}]+)\} from ['"]([^'"]+)['"];$/gm,
			(_, names: string, from: string) => {
				return `const {${names.replaceAll(" as ", ": ")}} = modules.get(${JSON.stringify(from)});`;
			},
		)
		.replaceAll(
			/^import (?:\* as )?([$\w]+) from ['"]([^'"]+)['"];$/gm,
			(_, binding: string, from: string) => {
				return `const ${binding} = modules.get(${JSON.stringify(from)});`;
			},
		)
		.replace(`export default function ${declared}(`, `function ${declared}(`);
	if (/^(?:import|export) /m.test(body)) throw new Error(`${name}: an import or export is left.`);
	// Boundary: the module's body takes the imports and returns its component function.
	// oxlint-disable-next-line no-new-func, typescript/no-implied-eval -- runs what Svelte compiled from generated pages
	const module = new Function("modules", `${body}\nreturn ${declared};`) as (
		imports: typeof modules,
	) => Component;
	return module(modules);
}

/** One file's JavaScript as `copy`. */
function compiledFile(
	file: string,
	source: string,
	copy: Copy,
	options: CompileOptions = {},
): string {
	const experimental = { async: options.async === true };
	const target =
		copy === "client"
			? {
					generate: "client" as const,
					experimental: { ...experimental, customRenderer: RENDERER },
				}
			: { generate: "server" as const, experimental };
	let written = source;
	if (options.asBuilt === true) {
		const own = mainThreadFunctionsSource(new rspack.sources.RawSource(source), file, {
			isMainThread: copy === "server",
			isReplaceable: false,
			valueFrom: FUNCTION_VALUE,
			bodiesFrom: FUNCTION_BODIES,
		});
		const edited =
			copy === "client" ? bareAttributesSource(own) : typedValuesSource(own, TYPED_VALUES);
		written = edited.source().toString();
	}
	return compile(written, { ...target, filename: file, runes: true }).js.code;
}

/** `Page.svelte`'s JavaScript as `copy`, written as the binding's build writes it. */
export function compiledCode(files: SourceFiles, copy: Copy): string {
	return compiledFile("Page.svelte", files["Page.svelte"] ?? "", copy, { asBuilt: true });
}

/**
 * Compiles every file as one copy and returns `Page.svelte`'s component. A file imports only files
 * whose names sort before its own, and itself.
 */
export function compiled(files: SourceFiles, copy: Copy, options: CompileOptions = {}): Component {
	const own =
		copy === "client" ? { ...background, ...backgroundPage } : { ...mainThread, ...mainThreadPage };
	const modules = new Map<string, unknown>([
		["svelte", copy === "client" ? svelte : svelteServer],
		["svelte/events", events],
		["svelte/internal/client", client],
		["svelte/internal/server", server],
		[RENDERER, renderer],
		[TYPED_VALUES, typedValues],
		[FUNCTION_VALUE, functionValue],
		[FUNCTION_BODIES, mainThread],
		["@sohedra/lynx-next", { ...gestures, ...own }],
	]);
	for (const file of Object.keys(files).sort()) {
		const name = file.replace(/\.svelte$/, "");
		const code = compiledFile(file, files[file] ?? "", copy, options);
		modules.set(`./${file}`, run(name, code, modules));
	}
	const page = modules.get("./Page.svelte");
	if (page === undefined) throw new Error("No Page.svelte.");
	// Boundary: `run` put a component there.
	return page as Component;
}

/** Runs `work` with Svelte's experimental async on, as a page compiled with it turns it on. */
export async function inAsyncMode<T>(work: () => Promise<T>): Promise<T> {
	enable_async_mode_flag();
	try {
		return await work();
	} finally {
		disable_async_mode_flag();
	}
}
