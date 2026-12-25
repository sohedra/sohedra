import nodeModule from "node:module";

import { compile, compileModule, parse } from "svelte/compiler";
import type { CompileOptions, CompileResult } from "svelte/compiler";

import { checkMarkup } from "./checks.ts";
import { describe, describeError, describeTypeScriptError } from "./diagnostics.ts";
import type { WrittenFile } from "./diagnostics.ts";
import { applyEdits } from "./edits.ts";
import type { SourceMap } from "./edits.ts";
import { isInPackage } from "./packages.ts";
import { refuseOptions, RENDERER_MODULE } from "./svelte-options.ts";

/**
 * The files a loader compiles, their import with a query or not: components, and rune modules, which
 * have `.svelte.` anywhere in their name (`state.svelte.ts`, `state.svelte.test.ts`).
 */
export const SVELTE_FILE: RegExp = /\.svelte(\.([^.\\/?]+\.)*(js|ts))?(\?.*)?$/;

/** What a compile reads besides the source. */
export interface CompileFileOptions {
	/** The file's path, for messages and the source map. */
	filename: string;
	/** A development build: Svelte's checks and the places its messages name. */
	development?: boolean;
	/** Ends a component with the code that swaps it in a running app, for `import.meta.hot`. */
	hmr?: boolean;
	/** The app's options for Svelte's compiler. */
	compilerOptions?: CompileOptions;
}

/** Compiled JavaScript, and its map back to the file as written. */
export interface Compiled {
	code: string;
	map: SourceMap;
	/** Svelte's warnings with their place; none for a package, which the app can't change. */
	warnings: string[];
	/** Whether the code ends with what `hmr` asks for: a component of the app does. */
	isHot: boolean;
}

/** Compiles a component or, by its name, a rune module. */
export function compileFile(text: string, options: CompileFileOptions): Compiled {
	// Svelte leaves a byte order mark out of the places it gives, so they are places after it.
	const source = text.replace(/^\uFEFF/, "");
	const isComponent = options.filename.endsWith(".svelte");
	return isComponent ? compileComponent(source, options) : compileRuneModule(source, options);
}

/**
 * Compiles the component in `source`. Its mistakes the binding can see are errors with their
 * place; Svelte's own are Svelte's. A package's component compiles as it was written: in Svelte 4's
 * syntax too, and without its CSS, where the same in the app is an error.
 */
export function compileComponent(source: string, options: CompileFileOptions): Compiled {
	const { filename, development = false, hmr = false } = options;
	const isPackage = isInPackage(filename);
	const isHot = hmr && !isPackage;
	const appOptions = isPackage ? packageOptions(options) : (options.compilerOptions ?? {});
	refuseOptions(appOptions, filename);

	const written: WrittenFile = { filename, source, sourceOffset: (offset) => offset };
	const ast = attempt(written, () => parse(source, { modern: true }));
	const edits = checkMarkup(ast, { source, filename, isPackage });
	const edited = applyEdits(source, edits, filename);
	written.sourceOffset = edited.sourceOffset;
	const result = attempt(written, () =>
		compile(edited.code, {
			...appOptions,
			filename,
			generate: "client",
			// The custom renderer builds a template node by node; it has no HTML to parse.
			fragments: "tree",
			runes: isPackage ? undefined : true,
			dev: development,
			hmr: isHot,
			css: "external",
			experimental: { ...appOptions.experimental, customRenderer: RENDERER_MODULE },
			sourcemap: edits.length > 0 ? edited.map : undefined,
		}),
	);
	return { ...compiled(result, written), isHot };
}

function compileRuneModule(source: string, options: CompileFileOptions): Compiled {
	const { filename, development = false, compilerOptions = {} } = options;
	const { experimental, rootDir, warningFilter } = compilerOptions;
	const { code, keepsPlaces } = filename.endsWith(".ts")
		? stripTypes(source, filename)
		: { code: source, keepsPlaces: true };
	const written: WrittenFile = {
		filename,
		source,
		sourceOffset: (offset) => (keepsPlaces ? offset : null),
	};
	const result = attempt(written, () =>
		compileModule(code, {
			rootDir,
			warningFilter,
			experimental: { async: experimental?.async },
			filename,
			generate: "client",
			dev: development,
		}),
	);
	return compiled(result, written);
}

/** Of the app's options, a package's component gets the one that holds for all code of the app. */
function packageOptions({ compilerOptions }: CompileFileOptions): CompileOptions {
	return { experimental: { async: compilerOptions?.experimental?.async } };
}

function attempt<Result>(file: WrittenFile, step: () => Result): Result {
	try {
		return step();
	} catch (error) {
		throw describeError(error, file);
	}
}

function compiled(result: CompileResult, file: WrittenFile): Compiled {
	const warnings = isInPackage(file.filename) ? [] : result.warnings;
	// Boundary: Svelte's map is a version 3 source map.
	const map = result.js.map as unknown as SourceMap;
	// Where the places are lost, each line leads to the start of the file: that much is right.
	const fileOnly = result.js.code.split("\n").fill("AAAA").join(";");
	const mappings = file.sourceOffset(0) === null ? fileOnly : map.mappings;
	return {
		code: result.js.code,
		// Svelte puts in what it compiled, whose lines are not those the map leads to.
		map: { ...map, mappings, sourcesContent: [file.source] },
		warnings: warnings.map((warning) => describe(warning, file)),
		isHot: false,
	};
}

interface BunTranspilerOptions {
	loader: "ts";
	target: "bun";
	define: Record<string, string>;
}

/** What is used of Bun's global here, which Node's types don't declare. */
interface BunGlobal {
	Transpiler: new (options: BunTranspilerOptions) => { transformSync(code: string): string };
}

/** JavaScript of a TypeScript source. */
interface Stripped {
	code: string;
	/** Whether each character is where it was: on Node.js. Bun writes the code anew, without a map. */
	keepsPlaces: boolean;
}

function stripTypes(source: string, filename: string): Stripped {
	// Boundary: `Bun` is there on Bun only, which has no `stripTypeScriptTypes`.
	const { Bun: bun } = globalThis as unknown as { Bun?: BunGlobal };
	try {
		if (bun === undefined) {
			return { code: nodeModule.stripTypeScriptTypes(source), keepsPlaces: true };
		}
		// Bun would write `NODE_ENV` in as it is now: a bundle has its own, which `define` gives it.
		const nodeEnv = "process.env.NODE_ENV";
		const options = { loader: "ts", target: "bun", define: { [nodeEnv]: nodeEnv } } as const;
		return { code: new bun.Transpiler(options).transformSync(source), keepsPlaces: false };
	} catch (error) {
		throw describeTypeScriptError(error, { filename, source });
	}
}
