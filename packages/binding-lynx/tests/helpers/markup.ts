import { isTextElement } from "../../src/shared/elements/tags.ts";

/** An element or a text, in document order, as one of the two copies has it. */
export type MarkupItem =
	| { readonly kind: "element"; readonly tag: string; readonly attributes: Record<string, string> }
	| { readonly kind: "text"; readonly text: string };

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

function unescaped(text: string): string {
	return text.replaceAll(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => entities[name] ?? "");
}

const tokens =
	/<!--[\s\S]*?-->|<\/[a-z-]+>|<([a-z][a-z-]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g;

/**
 * The server copy's elements and texts; a comment ends a text, an empty one is left out, and so is
 * one outside a text element, which Lynx doesn't show.
 */
export function serverItems(markup: string): MarkupItem[] {
	const items: MarkupItem[] = [];
	const open: string[] = [];
	for (const [token, tag, attributeText, text] of markup.matchAll(tokens)) {
		if (token.startsWith("</")) {
			open.pop();
		}
		if (tag !== undefined) {
			if (!token.endsWith("/>")) {
				open.push(tag);
			}
			const attributes: Record<string, string> = {};
			for (const [, name = "", value] of (attributeText ?? "").matchAll(
				/\s+([^\s=>]+)(?:="([^"]*)")?/g,
			)) {
				attributes[name] = unescaped(value ?? "");
			}
			items.push({ kind: "element", tag, attributes });
		} else if (text !== undefined && isTextElement(open.at(-1) ?? "")) {
			items.push({ kind: "text", text: unescaped(text) });
		}
	}
	return items;
}
