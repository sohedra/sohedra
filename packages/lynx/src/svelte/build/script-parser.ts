// The parser Svelte reads a component's scripts with, from the same packages, for plain modules.

import { tsPlugin } from "@sveltejs/acorn-typescript";
import { Parser } from "acorn";
import type { Program } from "acorn";

/**
 * Parses a script to an ESTree program (with positions and `loc`), TypeScript's nodes included.
 * acorn's types list none of TypeScript's nodes: a reader of a TypeScript program reads them by
 * shape.
 */
export type ScriptParser = (source: string, typescript: boolean) => Program;

const TYPESCRIPT = Parser.extend(tsPlugin());
const TSX = Parser.extend(tsPlugin({ jsx: true }));

/**
 * The parser Svelte reads a component's scripts with: acorn and its TypeScript plugin, at the
 * ranges Svelte depends on. With `jsx`, it also reads JSX, in JavaScript too (through the
 * TypeScript plugin, which has the only JSX reader of the two).
 */
export function scriptParser(options: { jsx?: boolean } = {}): ScriptParser {
	const typed = options.jsx ? TSX : TYPESCRIPT;
	return (source, typescript) => {
		const read = (sourceType: "module" | "script"): Program =>
			(typescript || options.jsx ? typed : Parser).parse(source, {
				sourceType,
				ecmaVersion: "latest",
				locations: true,
			});
		try {
			return read("module");
		} catch (error) {
			// A script that is not a module (CommonJS in a dependency) may use what modules
			// forbid. The module's error is the one to report.
			try {
				return read("script");
			} catch {
				throw error;
			}
		}
	};
}
