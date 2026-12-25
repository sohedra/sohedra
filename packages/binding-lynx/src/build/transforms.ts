import { rspack } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { parse } from "svelte/compiler";
import type { AST } from "svelte/compiler";

import { FRAME_ON_SERVER, markedName, TAG } from "../shared/markup-values.ts";

// What every edit of a component's source is made with.

export type Source = Rspack.sources.Source;

/** A stretch of the component's source. */
export interface Stretch {
	readonly start: number;
	readonly end: number;
}

/** Text to put in place of a stretch of source. */
export interface Edit extends Stretch {
	readonly text: string;
}

/** New text, and the stretches of source that stay where they are in it, so source maps find them. */
type Written = readonly (string | Stretch)[];

/** The edits that leave `written` in place of `from`. */
function editsTo(from: Stretch, written: Written): Edit[] {
	const edits: Edit[] = [];
	let { start } = from;
	let text = "";
	for (const part of written) {
		if (typeof part === "string") {
			text += part;
		} else {
			edits.push({ start, end: part.start, text });
			start = part.end;
			text = "";
		}
	}
	return [...edits, { start, end: from.end, text }];
}

/** `source` with each of `edits` in place; `source` itself when there is none. */
export function edited(source: Source, edits: readonly Edit[]): Source {
	if (edits.length === 0) return source;
	const replaced = new rspack.sources.ReplaceSource(source);
	for (const { start, end, text } of edits) {
		replaced.replace(start, end - 1, text);
	}
	return replaced;
}

function textOf(source: Source): string {
	return source.source().toString();
}

// The background's copy: attributes without a value.

type Element = AST.RegularElement | AST.SvelteElement;

/**
 * The client copy's source with each attribute an element has without a value set to `true`: Svelte
 * gives `""`, which Lynx reads as false. `class` and `style` are left as they are, and a handler
 * without a value, which Svelte's compiler refuses. An `oncatch…` handler that may be null goes in a
 * spread, where Svelte listens only when it isn't: a listener that does nothing still stops the event.
 *
 * @workaround bare-attribute kind=svelte-gap delete-when="Svelte gives a custom renderer `true` for an attribute without a value"
 * @workaround null-handler kind=svelte-gap delete-when="Svelte adds no listener for a handler that is null"
 */
export function bareAttributesSource(source: Source): Source {
	const component = textOf(source);
	const edits: Edit[] = [];
	for (const element of elementsIn(parse(component, { modern: true }).fragment)) {
		for (const attribute of element.attributes) {
			if (attribute.type !== "Attribute") continue;
			if (mayCatchNothing(attribute)) {
				const handler = expressionWritten(component, attribute);
				const written = [`{...{ ${JSON.stringify(attribute.name)}: (`, ...handler, ") }}"];
				edits.push(...editsTo(attribute, written));
			}
			if (attribute.value !== true) continue;
			if (/^(?:class$|style$|on)/.test(attribute.name)) continue;
			edits.push({ start: attribute.end, end: attribute.end, text: "={true}" });
		}
	}
	return edited(source, edits);
}

/** Whether it is an `oncatch…` handler that may be null: any but a function written in its place. */
function mayCatchNothing(attribute: Element["attributes"][number]): boolean {
	if (attribute.type !== "Attribute" || !attribute.name.startsWith("oncatch")) return false;
	const type = expressionOf(attribute)?.expression.type;
	return type !== undefined && type !== "ArrowFunctionExpression" && type !== "FunctionExpression";
}

/** The value when Svelte takes it as one expression, with or without quotes around its braces. */
function expressionOf({ value }: AST.Attribute): AST.ExpressionTag | null {
	if (value === true) return null;
	if (!Array.isArray(value)) return value;
	const [first] = value;
	return value.length === 1 && first?.type === "ExpressionTag" ? first : null;
}

/** The attribute's value as an expression that gives what the client copy sets. */
function expressionWritten(component: string, attribute: AST.Attribute): Written {
	const { name, value } = attribute;
	if (value === true) return ["true"];
	const expression = expressionOf(attribute);
	if (expression !== null) {
		// A shorthand attribute's value, `{loop}`, starts at the name, not the brace.
		return [component.charAt(expression.start) === "{" ? inBraces(expression) : name];
	}
	const parts = Array.isArray(value) ? value : [value];
	if (parts.every((part) => part.type === "Text")) {
		return [JSON.stringify(parts.map((part) => part.data).join(""))];
	}
	const pieces = parts.flatMap((part) => {
		return part.type === "Text"
			? part.data.replace(/[\\`$]/g, "\\$&")
			: ["${(", inBraces(part), `) ?? ""}`];
	});
	return ["`", ...pieces, "`"];
}

function inBraces({ start, end }: AST.ExpressionTag): Stretch {
	return { start: start + 1, end: end - 1 };
}

/** Every element in `node` and the blocks and components inside it, at any depth. */
function* elementsIn(node: unknown): Generator<Element> {
	if (Array.isArray(node)) {
		for (const child of node) {
			yield* elementsIn(child);
		}
		return;
	}
	if (typeof node !== "object" || node === null || !("type" in node)) return;
	if (node.type === "RegularElement" || node.type === "SvelteElement") {
		// Boundary: the parser gives these two types only to elements.
		yield node as Element;
	}
	for (const [key, child] of Object.entries(node)) {
		if (key !== "metadata" && key !== "expression" && key !== "attributes") {
			yield* elementsIn(child);
		}
	}
}

// The main thread's copy: the values and tags the first frame needs.

const TYPED = "__sohedra_typed";
const TYPED_ATTRIBUTES = "__sohedra_typedAttributes";
const HANDLER_FLAG = "__sohedra_handlerFlag";

/**
 * The server copy's source with every attribute on an element written under a marked name, its value
 * through `typed()` from `from` and a handler as a flag. A spread goes through `typedAttributes()`.
 * `class`, `style` and component props are left as they are. A `<frame>` gets a tag that Svelte's
 * server lets in other elements.
 *
 * @workaround typed-markup kind=svelte-gap delete-when="Svelte's server gives a custom renderer names and values as the app wrote them"
 */
export function typedValuesSource(source: Source, from: string): Source {
	const component = textOf(source);
	const ast = parse(component, { modern: true });
	const selected = namesSelectedIn(ast.css);
	const edits = framesRenamed(component, ast);
	for (const element of elementsIn(ast.fragment)) {
		// Svelte merges these elements' attributes when it draws them, and then skips null handlers.
		const merged =
			element.type === "SvelteElement" ||
			element.attributes.some((attribute) => {
				return attribute.type === "SpreadAttribute" || mayCatchNothing(attribute);
			});
		for (const attribute of element.attributes) {
			if (attribute.type === "SpreadAttribute") {
				edits.push(...editsTo(attribute, spreadWritten(component, attribute)));
			} else if (attribute.type === "Attribute") {
				const written = attributeWritten(component, attribute, merged, selected);
				if (written !== null) {
					edits.push(...editsTo(attribute, written));
				}
			}
		}
	}
	if (edits.length === 0) return source;

	const names = `typed as ${TYPED}, typedAttributes as ${TYPED_ATTRIBUTES}, handlerFlag as ${HANDLER_FLAG}`;
	const imports = `import { ${names} } from ${JSON.stringify(from)};`;
	// Boundary: the parser leaves `instance` undefined, not null, when there is no script.
	const instance = ast.instance as AST.Script | null | undefined;
	if (instance === null || instance === undefined) {
		edits.push({ start: 0, end: 0, text: `<script>${imports}</script>\n` });
	} else {
		// Boundary: the parser gives a script's program a place, as its types omit.
		const { start } = instance.content as typeof instance.content & Stretch;
		edits.push({ start, end: start, text: imports });
	}
	return edited(source, edits);
}

/** Every `<frame>`, and the component's own CSS for it, under the tag the server copy writes. */
function framesRenamed(component: string, { css, fragment }: AST.Root): Edit[] {
	const edits: Edit[] = [];
	for (const node of cssNodesIn(css)) {
		if (node.type === "TypeSelector" && node.name === "frame") {
			edits.push({ start: node.start, end: node.end, text: FRAME_ON_SERVER });
		}
	}
	for (const element of elementsIn(fragment)) {
		if (element.name !== "frame") continue;
		const start = element.start + "<".length;
		edits.push({ start, end: start + "frame".length, text: FRAME_ON_SERVER });
		const written = component.slice(element.start, element.end);
		const endTag = /<\/frame\s*>$/.exec(written);
		if (endTag !== null) {
			edits.push({
				start: element.start + endTag.index,
				end: element.end,
				text: `</${FRAME_ON_SERVER}>`,
			});
		}
	}
	return edits;
}

/** The nodes of the component's CSS, `node` among them. */
function* cssNodesIn(node: unknown): Generator<AST.CSS.Node> {
	if (typeof node !== "object" || node === null) return;
	if ("type" in node) {
		// Boundary: in the parser's tree of the CSS, what has a type is one of its nodes.
		yield node as AST.CSS.Node;
	}
	for (const child of Object.values(node)) {
		yield* cssNodesIn(child);
	}
}

function spreadWritten(component: string, attribute: AST.SpreadAttribute): Written {
	const start = component.indexOf("...", attribute.start) + 3;
	const end = component.lastIndexOf("}", attribute.end);
	return [`{...${TYPED_ATTRIBUTES}(`, { start, end }, ")}"];
}

function attributeWritten(
	component: string,
	attribute: AST.Attribute,
	merged: boolean,
	selected: ReadonlySet<string>,
): Written | null {
	const { name } = attribute;
	if (name === "class" || name === "style") return null;
	const marked = markedName(name);
	const expression = expressionWritten(component, attribute);
	if (name.startsWith("on")) {
		// Svelte's compiler refuses the rest, with its own error.
		if (expressionOf(attribute) === null) return null;
		if (mayCatchNothing(attribute)) {
			return [`{...{ ${JSON.stringify(marked)}: ${HANDLER_FLAG}(`, ...expression, ") }}"];
		}
		return merged ? [`${marked}={${HANDLER_FLAG}(`, ...expression, ")}"] : [`${marked}="${TAG}"`];
	}
	// Beside a spread, Svelte's server escapes static text twice.
	// @workaround spread-escape kind=svelte-bug delete-when="Svelte's server escapes static text beside a spread once"
	const text = merged ? null : staticText(attribute.value);
	const written =
		text === null ? [`${marked}={${TYPED}(`, ...expression, ")}"] : [`${marked}="${text}"`];
	if (!selected.has(name.toLowerCase())) return written;
	// Svelte scopes an element by the values it can see under the real name; this one writes nothing.
	const copy = expression.map((part) => {
		return typeof part === "string" ? part : component.slice(part.start, part.end);
	});
	return [`${name}={false ? (${copy.join("")}) : null} `, ...written];
}

/** What `typed()` gives for a value without expressions, as markup; `null` for any other value. */
function staticText(value: AST.Attribute["value"]): string | null {
	if (value === true) return `${TAG}true`;
	if (!Array.isArray(value)) return null;
	let text = "";
	for (const part of value) {
		if (part.type !== "Text") return null;
		text += part.data;
	}
	const escaped = text.replace(/[&<"{]/g, (character) => `&#${character.charCodeAt(0)};`);
	return escaped.startsWith(TAG) ? TAG + escaped : escaped;
}

/** The attribute names, in lower case, that the component's own CSS selects elements by. */
function namesSelectedIn(css: unknown): ReadonlySet<string> {
	const names = new Set<string>();
	for (const node of cssNodesIn(css)) {
		if (node.type === "IdSelector") {
			names.add("id");
		} else if (node.type === "AttributeSelector") {
			names.add(node.name.toLowerCase());
		}
	}
	return names;
}
