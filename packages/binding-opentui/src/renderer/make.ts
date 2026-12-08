// How each element's OpenTUI object is made: OpenTUI's renderables under the names its React
// binding gives them, and the inline elements every OpenTUI binding defines for itself.

import {
	ASCIIFontRenderable,
	BoxRenderable,
	CodeRenderable,
	DiffRenderable,
	InputRenderable,
	LineNumberRenderable,
	MarkdownRenderable,
	ScrollBoxRenderable,
	SelectRenderable,
	TabSelectRenderable,
	TextareaRenderable,
	TextAttributes,
	TextNodeRenderable,
	TextRenderable,
} from "@opentui/core";
import type { BaseRenderable, RenderContext, TextNodeOptions } from "@opentui/core";

/** Makes an element's OpenTUI object; `context` is null under an inline element, which needs none. */
export type Make = (
	context: RenderContext | null,
	options: Record<string, unknown>,
) => BaseRenderable;

/** A renderable class, as each of OpenTUI's is constructed. */
type RenderableClass = new (context: RenderContext, options: never) => BaseRenderable;

function block(Class: RenderableClass): Make {
	// Boundary: a block element is made only under a renderable, which has a context; its options
	// are the attributes as written, which OpenTUI's setters check.
	return (context, options) => new Class(context!, options as never);
}

/** An inline element with OpenTUI text attributes of its own (bold, italic…). */
function styled(attributes: number): Make {
	return (_context, options) => {
		const node = new TextNodeRenderable(options);
		node.attributes |= attributes;
		return node;
	};
}

/** A link: `href` sets OpenTUI's `link`, at first and on every change. */
class LinkNode extends TextNodeRenderable {
	set href(url: string | undefined) {
		this.link = url === undefined ? undefined : { url };
	}
}

/** The maker of every element of `ELEMENTS`, by tag. */
export const MAKERS: ReadonlyMap<string, Make> = new Map([
	["box", block(BoxRenderable)],
	["scrollbox", block(ScrollBoxRenderable)],
	["text", block(TextRenderable)],
	["input", block(InputRenderable)],
	["textarea", block(TextareaRenderable)],
	["select", block(SelectRenderable)],
	["tab-select", block(TabSelectRenderable)],
	["ascii-font", block(ASCIIFontRenderable)],
	["code", block(CodeRenderable)],
	["markdown", block(MarkdownRenderable)],
	["diff", block(DiffRenderable)],
	["line-number", block(LineNumberRenderable)],
	["span", styled(0)],
	["b", styled(TextAttributes.BOLD)],
	["i", styled(TextAttributes.ITALIC)],
	["u", styled(TextAttributes.UNDERLINE)],
	[
		"a",
		// Boundary: `href` is the link's own option; the rest are a text node's.
		(_context, { href, ...options }) => {
			const node = new LinkNode(options as TextNodeOptions);
			node.href = href as string | undefined;
			return node;
		},
	],
	["br", (_context, options) => TextNodeRenderable.fromString("\n", options)],
]);
