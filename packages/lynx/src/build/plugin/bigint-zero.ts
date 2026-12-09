// PrimJS 4.2.1 (Lynx 4.2) can't read a zero BigInt literal back from bytecode: the main thread's
// script fails to load. `BigInt(0)` is the same value unless a scope declares its own `BigInt`, which
// only an unminified script can keep.
// @workaround main-thread-bigint-zero kind=lynx-bug upstream=https://github.com/lynx-family/primjs/commit/5d2be8848a355d70a5ace0e197f7da532d9d52a4 delete-when="the oldest Lynx the binding supports ships a PrimJS that reads a zero BigInt from bytecode"

import type { ScriptParser } from "../../svelte/build/index.ts";

/** Text that may hold one: `0n`, `0x0n`, `0o0_0n`. */
const MAYBE = /\b0(?:[xXoObB][0_]+)?n\b/;

/** A node of the parser's tree, as far as this reads it. */
interface Node {
	type: string;
	start: number;
	end: number;
	value?: unknown;
	key?: Node;
	computed?: boolean;
}

/** Where a literal is in the script. */
export interface Span {
	start: number;
	end: number;
}

/** Nodes whose key, unless computed, is a name and not a value. */
const KEYED = new Set(["Property", "MethodDefinition", "PropertyDefinition"]);

/** Where `code` has a zero BigInt literal that is a value, in order. */
export function zeroBigInts(code: string, parse: ScriptParser): Span[] {
	if (!MAYBE.test(code)) return [];
	const found: Span[] = [];
	const visit = (value: unknown): void => {
		if (Array.isArray(value)) {
			for (const item of value) visit(item);
			return;
		}
		if (typeof value !== "object" || value === null) return;
		// Boundary: acorn's node types don't follow a walk through `Object.entries`, which types none.
		const node = value as Node;
		if (node.type === "Literal" && node.value === 0n)
			found.push({ start: node.start, end: node.end });
		for (const [key, child] of Object.entries(node)) {
			if (key === "loc" || (key === "key" && KEYED.has(node.type) && node.computed !== true))
				continue;
			visit(child);
		}
	};
	visit(parse(code, false));
	return found;
}
