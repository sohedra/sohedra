import type { AST } from "svelte/compiler";

import { ANSWER_PREFIX, elementInfo, isBlank, isCustomTag, sohedraError } from "../shared/index.ts";
import type { ElementInfo, MessageCode, MessageDetails } from "../shared/index.ts";
import { placeOf } from "./edits.ts";
import type { Edit } from "./edits.ts";

/** The element whose children are being read; null where the parent is not known here. */
interface Parent {
	tag: string;
	info: ElementInfo;
}

/** The attribute of the build's own that keeps an element's white space as written. */
const WHITE_SPACE = "whiteSpace";
/** What HTML joins: not a no-break space, which `trim` and `\s` take for one. */
const WHITE_SPACES = /[ \t\r\n\f]+/g;

function isWhiteSpacePre(attribute: AST.RegularElement["attributes"][number]): boolean {
	if (attribute.type !== "Attribute" || attribute.name !== WHITE_SPACE) return false;
	const { value } = attribute;
	return Array.isArray(value) && value[0]?.type === "Text" && value[0].data === "pre";
}

function rangeOf(node: object): { start: number; end: number } {
	// Boundary: Svelte's nodes have their place, which the types of its expressions leave out.
	const { start, end } = node as { start: number; end: number };
	return { start, end };
}

function takesNoText({ info }: Parent): boolean {
	return info.content === "none" || info.content === "lines";
}

type TemplateNode = AST.Fragment["nodes"][number];

/** What stands in the markup and shows nothing there. */
const UNDRAWN: ReadonlySet<TemplateNode["type"]> = new Set([
	"Comment",
	"ConstTag",
	"DebugTag",
	"DeclarationTag",
	"SnippetBlock",
] as const);

/**
 * Whether a `<br>` or a block element is what shows first in `nodes` from `index` on, forward
 * (`step` 1) or back (-1): a line of text ends there. `{#if}`, a component or a tag the build does
 * not know may show anything, so past one it is not.
 */
function meetsLineEnd(nodes: TemplateNode[], index: number, step: 1 | -1): boolean {
	const node = nodes[index];
	if (node === undefined) return false;
	const isWhiteSpace = node.type === "Text" && node.raw.replace(WHITE_SPACES, "") === "";
	if (isWhiteSpace || UNDRAWN.has(node.type)) return meetsLineEnd(nodes, index + step, step);
	const info = node.type === "RegularElement" ? elementInfo(node.name) : undefined;
	if (node.type !== "RegularElement" || info === undefined) return false;
	if (node.name === "br" || !info.inline) return true;
	if (node.attributes.some(isWhiteSpacePre)) return false;
	const inside = node.fragment.nodes;
	return meetsLineEnd(inside, step === 1 ? 0 : inside.length - 1, step);
}

/** An event attribute: `on` and a name (`onMouseDown`, and the mistaken `onmousedown`). */
const EVENT_ATTRIBUTE = /^on[A-Za-z]/;

/** Whether an attribute's value is one expression, as in `a={b}` and `a="{b}"`. */
function isExpression({ value }: AST.Attribute): boolean {
	if (value === true) return false;
	return !Array.isArray(value) || (value.length === 1 && value[0]!.type === "ExpressionTag");
}

/**
 * Code for a function that gives an object's `answers` the names the renderer has for them; null
 * stands for every event attribute.
 */
function renamer(answers: ReadonlySet<string> | null): string {
	const isAnswer =
		answers === null
			? `typeof key === "string" && ${EVENT_ATTRIBUTE}.test(key)`
			: [...answers].map((name) => `key === "${name}"`).join(" || ");
	const renamed = `${isAnswer} ? "${ANSWER_PREFIX}" + key : key`;
	return `((props) => Object.fromEntries(Reflect.ownKeys(props).map((key) => [${renamed}, props[key]])))`;
}

export interface CheckedFile {
	source: string;
	filename: string;
	/** A package's component: its CSS is taken out, as nobody here could. In the app it is a mistake. */
	isPackage: boolean;
}

/**
 * The edits the component's markup needs, after checking it. Throws the first mistake, as Svelte
 * does, its message ending in `file:line:column`.
 */
export function checkMarkup(ast: AST.Root, { source, filename, isPackage }: CheckedFile): Edit[] {
	const fail = <Code extends MessageCode>(
		code: Code,
		details: MessageDetails[Code],
		at: number,
	): never => {
		const { line, column } = placeOf(source, at);
		throw sohedraError(code, details, `${filename}:${line}:${column}`);
	};
	const edits: Edit[] = [];
	const css = (what: string, { start, end }: { start: number; end: number }): void => {
		if (!isPackage) {
			fail("no_css", { what }, start);
		}
		edits.push({ start, end, text: "" });
	};
	/** How many `whiteSpace="pre"` elements the walk is inside of. */
	let preDepth = 0;

	function element(node: AST.RegularElement, parent: Parent | null): void {
		const { name: tag, start } = node;
		const info = elementInfo(tag);
		// An element the app adds with `extend`, which only runs with the app, has a hyphen.
		if (!info && !isCustomTag(tag)) {
			fail("unknown_element", { tag }, start);
		}
		if (parent?.info.content === "none" || (parent?.info.content === "lines" && info?.inline)) {
			fail("nothing_inside", { what: `<${tag}>`, parent: parent.tag }, start);
		}
		if (parent?.info.content === "inline" && info && !info.inline) {
			fail("block_in_text", { tag, parent: parent.tag }, start);
		}
		attributes(node, info ?? null);
		content(node, info ? { tag, info } : null);
	}

	/** What is between an element's tags. */
	function content(node: AST.RegularElement | AST.SvelteElement, inside: Parent | null): void {
		const isPre = node.attributes.some(isWhiteSpacePre);
		if (isPre) {
			preDepth++;
		}
		fragment(node.fragment, inside);
		if (isPre) {
			preDepth--;
		}
	}

	/** `info` is null for an element the build does not know. */
	function attributes(
		node: AST.RegularElement | AST.SvelteElement,
		info: ElementInfo | null,
	): void {
		for (const attribute of node.attributes) {
			const { type, start, end } = attribute;
			if (type === "ClassDirective" || type === "StyleDirective") {
				const directive = type === "ClassDirective" ? "class" : "style";
				css(`${directive}:${attribute.name}`, attribute);
			}
			if (type !== "Attribute") continue;
			const { name } = attribute;
			if (name === "class" || name === "style") {
				css(name, attribute);
				continue;
			}
			if (info?.events && EVENT_ATTRIBUTE.test(name)) {
				const events = [...info.events, ...info.answers];
				if (!events.includes(name)) {
					fail("unknown_event", { name, tag: node.name, events: events.join(", ") }, start);
				}
			}
			if (name === WHITE_SPACE) {
				if (!isWhiteSpacePre(attribute)) {
					fail("white_space", {}, start);
				}
				edits.push({ start, end, text: "" });
			} else if (attribute.value === true && !EVENT_ATTRIBUTE.test(name)) {
				edits.push({ start: end, end, text: "={true}" });
			}
		}
		renameAnswers(node, info?.answers ?? null);
	}

	/**
	 * The text of a component as HTML has it, each run of white space one space: the line breaks and
	 * the indentation of the source are not the author's text, and beside a `<br>` or a block element
	 * nothing of it is. In `whiteSpace="pre"`, all of it is.
	 */
	function whiteSpace(node: AST.Text, siblings: TemplateNode[], index: number): void {
		if (preDepth > 0) {
			// Svelte trims and joins the space of a text, but not of an expression.
			edits.push({ ...rangeOf(node), text: `{${JSON.stringify(node.data)}}` });
			return;
		}
		for (const { 0: space, index: offset } of node.raw.matchAll(WHITE_SPACES)) {
			const start = node.start + offset;
			const end = start + space.length;
			const isAtLineEnd =
				(start === node.start && meetsLineEnd(siblings, index - 1, -1)) ||
				(end === node.end && meetsLineEnd(siblings, index + 1, 1));
			const text = isAtLineEnd ? "" : " ";
			if (space !== text) {
				edits.push({ start, end, text });
			}
		}
	}

	/**
	 * Svelte wraps the handler of an `on…` attribute in a function that returns nothing, and OpenTUI
	 * uses what these return. Under another name Svelte leaves the function as it is. Of an element
	 * the build does not know, any may answer: the renderer knows which are events.
	 */
	function renameAnswers(
		node: AST.RegularElement | AST.SvelteElement,
		answers: ReadonlySet<string> | null,
	): void {
		if (answers?.size === 0) return;
		for (const attribute of node.attributes) {
			if (attribute.type === "SpreadAttribute") {
				const { start, end } = rangeOf(attribute.expression);
				edits.push({ start, end: start, text: `${renamer(answers)}({ ...(` });
				edits.push({ start: end, end, text: ") })" });
			} else if (
				attribute.type === "Attribute" &&
				(answers?.has(attribute.name) ?? EVENT_ATTRIBUTE.test(attribute.name)) &&
				isExpression(attribute)
			) {
				const { name, start } = attribute;
				const isShorthand = source[start] === "{";
				const text = isShorthand ? `${ANSWER_PREFIX}${name}=` : ANSWER_PREFIX;
				edits.push({ start, end: start, text });
			}
		}
	}

	/** Custom properties on a component would be wrapped in an element with CSS. */
	function component(node: AST.Component | AST.SvelteComponent | AST.SvelteSelf): void {
		for (const attribute of node.attributes) {
			if (attribute.type === "Attribute" && attribute.name.startsWith("--")) {
				css(attribute.name, attribute);
			}
		}
		filled(node.fragment, null);
	}

	/**
	 * The content of what takes snippets. White space beside them is no content for Svelte, and as
	 * the text it becomes in `whiteSpace="pre"` it would be: `children` that nobody wrote.
	 */
	function filled(content: AST.Fragment, parent: Parent | null): void {
		const written = content.nodes.filter((node) => node.type !== "Text" || !isBlank(node.data));
		const hasContent = written.some(({ type }) => type !== "SnippetBlock" && type !== "Comment");
		fragment(hasContent ? content : { ...content, nodes: written }, parent);
	}

	function fragment(nodes: AST.Fragment | null | undefined, parent: Parent | null): void {
		const siblings = nodes?.nodes ?? [];
		for (const [index, node] of siblings.entries()) {
			switch (node.type) {
				case "RegularElement":
					element(node, parent);
					break;
				case "Text":
					whiteSpace(node, siblings, index);
					if (parent && takesNoText(parent) && !isBlank(node.data)) {
						fail(
							"nothing_inside",
							{ what: JSON.stringify(node.data.trim()), parent: parent.tag },
							node.start,
						);
					}
					break;
				case "ExpressionTag":
					if (parent && takesNoText(parent)) {
						fail("nothing_inside", { what: "{…}", parent: parent.tag }, node.start);
					}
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
				// A slot is one too: between its tags is what it shows when it is given nothing.
				case "KeyBlock":
				case "SlotElement":
					fragment(node.fragment, parent);
					break;
				case "SvelteBoundary":
					filled(node.fragment, parent);
					break;
				// A snippet or a component's children render wherever they are put.
				case "SnippetBlock":
					fragment(node.body, null);
					break;
				case "SvelteFragment":
					fragment(node.fragment, null);
					break;
				case "Component":
				case "SvelteComponent":
				case "SvelteSelf":
					component(node);
					break;
				case "SvelteElement":
					attributes(node, null);
					content(node, null);
					break;
				default:
					break;
			}
		}
	}

	/** Refuses what `<svelte:options>` may not ask for; a package's component is as it was written. */
	function options(): void {
		const given = ast.options;
		for (const { name, start } of given?.attributes ?? []) {
			const isForDom = name === "customRenderer" && given?.customRenderer === null;
			if (name === "customElement" || isForDom) {
				fail("dom_component", { name }, start);
			}
			if (isPackage) continue;
			if (name === "preserveWhitespace" && given?.preserveWhitespace === true) {
				fail("preserve_whitespace", {}, start);
			}
			if (name === "runes" && given?.runes === false) {
				fail("legacy_component", {}, start);
			}
		}
	}

	options();
	if (ast.css) {
		css("<style>", ast.css);
	}
	fragment(ast.fragment, null);
	return edits;
}
