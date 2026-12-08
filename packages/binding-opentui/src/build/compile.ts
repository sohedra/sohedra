// Compiles a component or a rune module for OpenTUI: Svelte's client output, through the custom
// renderer. The loaders for Node and Bun call these, and so would a bundler's plugin.

import { compile, compileModule, parse } from "svelte/compiler";

import { checkMarkup } from "./checks.ts";
import { applyEdits } from "./edits.ts";
import type { SourceMap } from "./edits.ts";

/** The module every component imports its renderer from. */
const RENDERER_MODULE = "@sohedra/binding-opentui/internal/renderer";

/** What a compile reads besides the source. */
export interface CompileFileOptions {
	/** The file's path, for messages and the source map. */
	filename: string;
	/** A development build: Svelte's checks and the places its messages name. */
	development?: boolean;
}

/** Compiled JavaScript, and its map back to the file as written. */
export interface Compiled {
	code: string;
	map: SourceMap;
}

/**
 * Compiles the component in `source`. Its mistakes the binding can see are errors with their
 * place; Svelte's own are Svelte's.
 */
export function compileComponent(source: string, options: CompileFileOptions): Compiled {
	const { filename, development = false } = options;
	const edits = checkMarkup(parse(source, { filename, modern: true }), source, filename);
	const edited = applyEdits(source, edits, filename);
	const result = compile(edited.code, {
		filename,
		generate: "client",
		// The custom renderer builds a template node by node; it has no HTML to parse.
		fragments: "tree",
		runes: true,
		dev: development,
		css: "external",
		experimental: { customRenderer: RENDERER_MODULE },
		sourcemap: edits.length > 0 ? edited.map : undefined,
	});
	// Boundary: Svelte's map is a version 3 source map.
	return { code: result.js.code, map: result.js.map as unknown as SourceMap };
}

/** Compiles a rune module (`.svelte.js`; a `.svelte.ts` has its types stripped first). */
export function compileRuneModule(source: string, options: CompileFileOptions): Compiled {
	const result = compileModule(source, {
		filename: options.filename,
		generate: "client",
		dev: options.development ?? false,
	});
	// Boundary: as in `compileComponent`.
	return { code: result.js.code, map: result.js.map as unknown as SourceMap };
}
