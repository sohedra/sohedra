// The compile step's look at a component's markup before Svelte compiles it: the mistakes it can
// see are errors here, with their place, instead of at run time; and a bare attribute
// (`<box focused>`) is written `focused={true}`, since Svelte would give the renderer `""`.

import type { AST } from "svelte/compiler";

import { ELEMENTS, sohedraError } from "../shared/index.ts";
import type { ElementInfo, MessageCode, MessageDetails } from "../shared/index.ts";
import type { Edit } from "./edits.ts";

/** The element whose children are being read; null where the parent is not known here. */
interface Parent {
	tag: string;
	info: ElementInfo;
}

/** An event attribute: `on` and a name (`onMouseDown`, and the mistaken `onmousedown`). */
const EVENT_ATTRIBUTE = /^on[A-Za-z]/;

/**
 * The edits the component's markup needs, after checking it. Throws the first mistake, as Svelte
 * does, its message ending in `file:line:column`.
 */
export function checkMarkup(ast: AST.Root, source: string, filename: string): Edit[] {
	const fail = <Code extends MessageCode>(
		code: Code,
		details: MessageDetails[Code],
		at: number,
	): never => {
		const before = source.slice(0, at);
		const line = before.split("\n").length;
		const column = at - before.lastIndexOf("\n");
		throw sohedraError(code, details, `${filename}:${line}:${column}`);
	};
	const edits: Edit[] = [];

	function element(node: AST.RegularElement, parent: Parent | null): void {
		const info = ELEMENTS.get(node.name);
		if (!info) return fail("unknown_element", { tag: node.name }, node.start);
		if (parent?.info.content === "inline" && !info.inline)
			fail("block_in_text", { tag: node.name, parent: parent.tag }, node.start);
		if (parent?.info.content === "elements" && info.inline)
			fail("text_where_none", { what: `<${node.name}>`, parent: parent.tag }, node.start);
		for (const attribute of node.attributes) {
			if (attribute.type === "ClassDirective" || attribute.type === "StyleDirective")
				fail(
					"no_css",
					{ what: `${attribute.type === "ClassDirective" ? "class" : "style"}:${attribute.name}` },
					attribute.start,
				);
			if (attribute.type !== "Attribute") continue;
			const { name } = attribute;
			if (name === "class" || name === "style") fail("no_css", { what: name }, attribute.start);
			if (EVENT_ATTRIBUTE.test(name) && !info.events.has(name))
				fail(
					"unknown_event",
					{ name, tag: node.name, events: [...info.events].join(", ") },
					attribute.start,
				);
			if (attribute.value === true)
				edits.push({ start: attribute.end, end: attribute.end, text: "={true}" });
		}
		fragment(node.fragment, { tag: node.name, info });
	}

	function fragment(nodes: AST.Fragment | null | undefined, parent: Parent | null): void {
		for (const node of nodes?.nodes ?? []) {
			switch (node.type) {
				case "RegularElement":
					element(node, parent);
					break;
				case "Text":
					if (parent?.info.content === "elements" && node.data.trim() !== "")
						fail(
							"text_where_none",
							{ what: JSON.stringify(node.data.trim()), parent: parent.tag },
							node.start,
						);
					break;
				case "ExpressionTag":
					if (parent?.info.content === "elements")
						fail("text_where_none", { what: "{…}", parent: parent.tag }, node.start);
					break;
				// Blocks render their content where they are.
				case "IfBlock":
					fragment(node.consequent, parent);
					fragment(node.alternate, parent);
					break;
				case "EachBlock":
					fragment(node.body, parent);
					fragment(node.fallback, parent);
					break;
				case "AwaitBlock":
					fragment(node.pending, parent);
					fragment(node.then, parent);
					fragment(node.catch, parent);
					break;
				case "KeyBlock":
				case "SvelteBoundary":
					fragment(node.fragment, parent);
					break;
				// A snippet or a component's children render wherever they are put.
				case "SnippetBlock":
					fragment(node.body, null);
					break;
				case "Component":
				case "SvelteComponent":
				case "SvelteSelf":
				case "SvelteElement":
					fragment(node.fragment, null);
					break;
				default:
					break;
			}
		}
	}

	if (ast.css) fail("no_css", { what: "<style>" }, ast.css.start);
	fragment(ast.fragment, null);
	return edits;
}
