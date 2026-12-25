import path from "node:path";

import { rspack } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { compile, compileModule, preprocess } from "svelte/compiler";
import type { CompileOptions, CompileResult, PreprocessorGroup, Warning } from "svelte/compiler";

const { OriginalSource, SourceMapSource } = rspack.sources;

export interface SvelteLoaderOptions {
	readonly compilerOptions: CompileOptions;
	/** The app's preprocessors, which run on a component first. */
	readonly preprocess?: PreprocessorGroup | PreprocessorGroup[] | undefined;
	/** Changes a component's source before Svelte compiles it. `file` is its path in the app. */
	readonly edit?: (source: Rspack.sources.Source, file: string) => Rspack.sources.Source;
	/** Changes what Svelte compiled it to, on the lines it has. `name` is the component's file. */
	readonly editCompiled?: ((code: string, name: string) => string) | undefined;
	/** Whether the component's script imports its CSS. */
	readonly importsCss: boolean;
	/** Whether to show Svelte's warnings: a file compiled twice shows them once. */
	readonly warn: boolean;
	/** Whether a component's warning isn't shown; `source` is what Svelte compiled. */
	readonly ignores?: (warning: Warning, source: string) => boolean;
}

/** The query of a component's request for its CSS. */
export const CSS_QUERY = "svelte-css";

interface Compiled {
	readonly code: string;
	readonly map?: string;
}

/**
 * Compiles a Svelte component, to its CSS when the request has the `CSS_QUERY`, or a module with
 * runes (`.svelte.ts`), whose types are already gone.
 */
export default function svelteLoader(
	this: Rspack.LoaderContext<SvelteLoaderOptions>,
	source: string,
	map?: string,
): void {
	const done = this.async();
	const isComponent = this.resourcePath.endsWith(".svelte");
	const compiled = isComponent
		? compiledComponent(this, source)
		: compiledModule(this, source, map);
	compiled.then(
		({ code, map }) => done(null, code, map),
		// Boundary: Svelte's compiler, the preprocessors and our edits throw only errors.
		(error: unknown) => done(isPlaced(error) ? shown(error) : (error as Error)),
	);
}

async function compiledModule(
	loader: Rspack.LoaderContext<SvelteLoaderOptions>,
	source: string,
	typesMap: string | undefined,
): Promise<Compiled> {
	const { compilerOptions, warn } = loader.getOptions();
	const { js, warnings } = compileModule(source, {
		...compilerOptions,
		filename: loader.resourcePath,
	});
	if (warn) {
		showWarnings(loader, warnings);
	}
	// The map leads to the source without its types, and `typesMap` from there to the file.
	const name = path.basename(loader.resourcePath);
	const toFile = new SourceMapSource(js.code, name, js.map.toString(), source, typesMap, true);
	return { code: js.code, map: JSON.stringify(toFile.map()) };
}

async function compiledComponent(
	loader: Rspack.LoaderContext<SvelteLoaderOptions>,
	source: string,
): Promise<Compiled> {
	const options = loader.getOptions();
	const { editCompiled, importsCss, warn } = options;
	const filename = loader.resourcePath;
	const name = path.basename(filename);
	const preprocessed = await preprocess(source, options.preprocess ?? [], { filename });
	const { code: written, dependencies, map } = preprocessed;
	for (const file of dependencies ?? []) {
		loader.addDependency(file);
	}

	// Svelte has no map when no preprocessor ran, and types its own as any object.
	const own =
		map === null || map === undefined
			? new OriginalSource(written, name)
			: new SourceMapSource(written, name, JSON.stringify(map));
	const compilerOptions = { ...options.compilerOptions, filename };
	const file = path.relative(loader.rootContext, filename);
	const { css, js, warnings } = compiledWith(options, own, file, compilerOptions);
	if (loader.resourceQuery === `?${CSS_QUERY}`) return { code: css?.code ?? "" };
	if (warn) {
		showWarnings(loader, warnings);
	}
	const code = editCompiled?.(js.code, name) ?? js.code;
	const request = `./${name}`;
	// The bundler takes the CSS for the file named before `!=!`, and picks its rules by that name.
	const cssImport = `\nimport "${request}.css?${CSS_QUERY}!=!${request}?${CSS_QUERY}";\n`;
	return {
		code: importsCss && css !== null ? code + cssImport : code,
		map: mapTo(filename, source, js.map),
	};
}

function compiledWith(
	{ edit, ignores }: SvelteLoaderOptions,
	source: Rspack.sources.Source,
	file: string,
	options: CompileOptions,
): CompileResult {
	try {
		const edited = edit?.(source, file) ?? source;
		// Without an edit or a preprocessor's map, Svelte's own map is more exact.
		const sourcemap = edited instanceof OriginalSource ? null : edited.map();
		const mapped = sourcemap === null ? options : { ...options, sourcemap };
		const code = edited.source().toString();
		const compiled = compile(code, mapped);
		return {
			...compiled,
			warnings: compiled.warnings.filter((warning) => ignores?.(warning, code) !== true),
		};
	} catch (error) {
		// The source without our edits fails the same way, and shows the app's own code.
		compile(source.source().toString(), options);
		throw error;
	}
}

function showWarnings(
	loader: Rspack.LoaderContext<SvelteLoaderOptions>,
	warnings: CompileResult["warnings"],
): void {
	for (const warning of warnings) {
		loader.emitWarning(shown(warning));
	}
}

function isPlaced(error: unknown): error is Warning {
	return error instanceof Error && "code" in error && "frame" in error;
}

/** Svelte's error or warning with its place and code in the message, all that Rspack prints of it. */
function shown({ code, message, filename, start, frame }: Warning): Error {
	const place = start ? `${filename}:${start.line}:${start.column + 1}` : filename;
	const error = new Error([`${code}: ${message}`, place, frame].filter(Boolean).join("\n"));
	// It would name lines of this loader.
	error.stack = "";
	return error;
}

/**
 * Svelte's map of a component's script with the component as it is in its file, where Svelte has the
 * source it compiled. The `<style>` at its end is left out: with it, an edit of the CSS alone would
 * change the script too, and hot reload would restart the component.
 */
function mapTo(filename: string, source: string, map: CompileResult["js"]["map"]): string {
	const withoutStyle = source.replace(/<style[^>]*>(?:(?!<\/style>)[^])*<\/style>\s*$/, "");
	const folder = path.dirname(filename);
	const sourcesContent = map.sources.map((from) => {
		return path.resolve(folder, from) === filename ? withoutStyle : null;
	});
	const { version, names, sources, mappings } = map;
	return JSON.stringify({ version, names, sources, sourcesContent, mappings });
}
