import { rspack } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { parse } from "svelte/compiler";
import type { AST } from "svelte/compiler";

import { FRAME_ON_SERVER } from "../elements/tags.ts";
import { markedName, TAG } from "../first-frame/typed-values.ts";

type Element = AST.RegularElement | AST.SvelteElement;

type Source = Rspack.sources.Source;

/** A stretch of the component's source. */
interface Stretch {
	readonly start: number;
	readonly end: number;
}

/** Text to put in place of a stretch of source. */
interface Edit extends Stretch {
	readonly text: string;
}

/** New text, and the stretches of source that stay where they are in it, so source maps find them. */
type Written = readonly (string | Stretch)[];

const TYPED = "__sohedra_typed";
const TYPED_ATTRIBUTES = "__sohedra_typedAttributes";
const HANDLER_FLAG = "__sohedra_handlerFlag";

/**
 * The client copy's source with each attribute an element has without a value set to `true`: Svelte
 * gives `""`, which Lynx reads as false. `class` and `style` are left as they are, and a handler
 * without a value, which Svelte's compiler refuses. An `oncatch…` handler that may be null goes in a
 * spread, where Svelte listens only when it isn't: a listener that does nothing still stops the event.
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

/**
 * The server copy's source with every attribute on an element written under a marked name, its value
 * through `typed()` from `from` (rule 6) and a handler as a flag (rule 5). A spread goes through
 * `typedAttributes()`. `class`, `style` and component props are left as they are. A `<frame>` gets a
 * tag that Svelte's server lets in other elements.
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
	const edits = typeSelectorsIn(css)
		.filter(({ name }) => name === "frame")
		.map(({ start, end }) => ({ start, end, text: FRAME_ON_SERVER }));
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

/** The selectors by tag in the component's CSS. */
function typeSelectorsIn(node: unknown): AST.CSS.TypeSelector[] {
	if (typeof node !== "object" || node === null) return [];
	const found = Object.values(node).flatMap(typeSelectorsIn);
	if ("type" in node && node.type === "TypeSelector") {
		// Boundary: the parser gives this type only to a selector by tag.
		found.push(node as AST.CSS.TypeSelector);
	}
	return found;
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
		if (!isExpression(attribute)) return null;
		if (mayCatchNothing(attribute)) {
			return [`{...{ ${JSON.stringify(marked)}: ${HANDLER_FLAG}(`, ...expression, ") }}"];
		}
		return merged ? [`${marked}={${HANDLER_FLAG}(`, ...expression, ")}"] : [`${marked}="${TAG}"`];
	}
	// Beside a spread, Svelte's server escapes static text twice.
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

/** Whether it is an `oncatch…` handler that may be null: any but a function written in its place. */
function mayCatchNothing(attribute: Element["attributes"][number]): boolean {
	if (attribute.type !== "Attribute" || !attribute.name.startsWith("oncatch")) return false;
	if (!isExpression(attribute)) return false;
	const [value] = Array.isArray(attribute.value) ? attribute.value : [attribute.value];
	if (value === true || value?.type !== "ExpressionTag") return false;
	const { type } = value.expression;
	return type !== "ArrowFunctionExpression" && type !== "FunctionExpression";
}

/** Whether Svelte takes the value as one expression, with or without quotes around its braces. */
function isExpression({ value }: AST.Attribute): boolean {
	if (value === true) return false;
	return !Array.isArray(value) || (value.length === 1 && value[0]?.type === "ExpressionTag");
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

/** The attribute's value as an expression that gives what the client copy sets. */
function expressionWritten(component: string, { name, value }: AST.Attribute): Written {
	if (value === true) return ["true"];
	const parts = Array.isArray(value) ? value : [value];
	const [first] = parts;
	if (parts.length === 1 && first?.type === "ExpressionTag") {
		// A shorthand attribute's value, `{loop}`, starts at the name, not the brace.
		return [component.charAt(first.start) === "{" ? inBraces(first) : name];
	}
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

/** The attribute names, in lower case, that the component's own CSS selects elements by. */
function namesSelectedIn(node: unknown, into = new Set<string>()): ReadonlySet<string> {
	if (typeof node !== "object" || node === null) return into;
	if ("type" in node) {
		if (node.type === "IdSelector") {
			into.add("id");
		}
		if (node.type === "AttributeSelector" && "name" in node) {
			into.add(String(node.name).toLowerCase());
		}
	}
	for (const child of Object.values(node)) {
		namesSelectedIn(child, into);
	}
	return into;
}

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

function edited(source: Source, edits: readonly Edit[]): Source {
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
