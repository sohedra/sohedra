// Where a development build says each template element was written: Svelte's compiled code passes
// `$.add_locations` a table of `[line, column, children]` and `$.element` one `[line, column]`,
// counted in the text it compiled, which the build's passes edited. The build moves them back.

import type { CallExpression, Expression, SpreadElement } from "acorn";

import { nodes } from "./ast.ts";
import { scriptParser } from "./script-parser.ts";

/** A place as Svelte counts it: the line from 1, the column from 0. */
export type ElementPlace = [line: number, column: number];

const parse = scriptParser();

/** A number of a place, with where it is written; `undefined` for anything else. */
function placeNumber(
	node: Expression | SpreadElement | null | undefined,
): { value: number; start: number; end: number } | undefined {
	return node?.type === "Literal" && typeof node.value === "number"
		? { value: node.value, start: node.start, end: node.end }
		: undefined;
}

/**
 * `code`, a component Svelte compiled for development, with each element's place written as
 * `move` gives it. A place is its call's last argument: nothing after it on its line has a place
 * in the source map, which stays as it is.
 */
export function moveElementPlaces(
	code: string,
	move: (place: ElementPlace) => ElementPlace,
): string {
	const edits: { start: number; end: number; text: string }[] = [];
	const write = (place: Expression | SpreadElement | null): void => {
		if (place?.type !== "ArrayExpression") return;
		const [lineNode, columnNode, children] = place.elements;
		const line = placeNumber(lineNode);
		const column = placeNumber(columnNode);
		// A shape the `dev-element-places` contract check does not know stays as Svelte wrote it.
		if (!line || !column) return;
		const [toLine, toColumn] = move([line.value, column.value]);
		edits.push({ start: line.start, end: line.end, text: String(toLine) });
		edits.push({ start: column.start, end: column.end, text: String(toColumn) });
		if (children?.type === "ArrayExpression") for (const child of children.elements) write(child);
	};
	for (const node of nodes(parse(code, false))) {
		if (node.type !== "CallExpression") continue;
		// Boundary: `nodes` yields untyped objects; acorn made this one, a `CallExpression`.
		const { callee, arguments: args } = node as unknown as CallExpression;
		if (callee.type !== "MemberExpression" || callee.object.type !== "Identifier") continue;
		if (callee.object.name !== "$" || callee.property.type !== "Identifier") continue;
		const last = args.at(-1);
		if (last?.type !== "ArrayExpression") continue;
		if (callee.property.name === "element") write(last);
		else if (callee.property.name === "add_locations")
			for (const place of last.elements) write(place);
	}
	let written = "";
	let cursor = 0;
	for (const { start, end, text } of edits.toSorted((a, b) => a.start - b.start)) {
		written += code.slice(cursor, start) + text;
		cursor = end;
	}
	return written + code.slice(cursor);
}
