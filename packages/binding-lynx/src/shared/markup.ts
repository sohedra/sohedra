import type { SendableValue } from "./elements/attributes.ts";
import { attributeEvent } from "./elements/events.ts";
import type { LynxEvent } from "./elements/events.ts";
import { rowKeyOf } from "./elements/list.ts";
import { isTextElement, lynxTag } from "./elements/tags.ts";
import { TAG, typedObjectJson, unmarkedName, untyped } from "./markup-values.ts";
import { ROOT_ID } from "./messages/ops.ts";

/** An element or text of the first frame. */
export interface DrawnNode {
	readonly id: number;
	/** An element's tag; empty for a text, as a tree node's. */
	readonly tag: string;
	readonly text: string;
	readonly attributes: Map<string, SendableValue>;
	readonly events: LynxEvent[];
	/** What it holds; for a list's row, `unread` has it. */
	readonly children: DrawnNode[];
	/** The markup of what a list's row holds; empty for any other node. */
	readonly unread: string;
}

/** The page the server copy's markup holds, and the id after the last it gave. */
export interface DrawnPage {
	readonly root: DrawnNode;
	readonly nextId: number;
}

/**
 * Reads the server copy's markup. Elements and texts are numbered after the root in document
 * order, a text only inside a text element, so both threads number them alike. What can't show in a list
 * is left out, and what a list's row holds is left unread.
 */
export function readMarkup(markup: string): DrawnPage {
	const reader = new MarkupReader(markup, ROOT_ID + 1);
	return { root: reader.contents(ROOT_ID, "page"), nextId: reader.nextId };
}

/** What a list's row holds, read from its markup. */
export function readRow({ id, tag, unread }: DrawnNode): DrawnNode[] {
	return new MarkupReader(unread, id + 1).contents(id, tag).children;
}

const ROW_START = "<list-item";
const ROW_END = "</list-item>";

/** Reads markup from start to end, each method from `index` to the end of what it is named for. */
class MarkupReader {
	nextId: number;
	private readonly markup: string;
	private index = 0;

	constructor(markup: string, firstId: number) {
		this.markup = markup;
		this.nextId = firstId;
	}

	/** The element `id` with what the whole markup holds. */
	contents(id: number, tag: string): DrawnNode {
		const parent = drawnNode(id, tag, "");
		this.children(parent);
		return parent;
	}

	/** What `parent` holds, and its end tag. */
	private children(parent: DrawnNode): void {
		while (this.index < this.markup.length) {
			if (this.markup.startsWith("<!--", this.index)) {
				this.skipPast("-->");
			} else if (this.markup.startsWith("</", this.index)) {
				this.skipPast(">");
				return;
			} else if (this.markup.charAt(this.index) === "<") {
				this.element(parent);
			} else {
				const text = this.upTo("<");
				if (isTextElement(parent.tag)) {
					parent.children.push(drawnNode(this.nextId++, "", unescaped(text)));
				}
			}
		}
	}

	private element(parent: DrawnNode): void {
		this.index++;
		const name = this.until(" />");
		const element = drawnNode(this.nextId++, lynxTag(name), "");
		this.skipSpaces();
		while (this.index < this.markup.length && !this.isAt("/>")) {
			this.attribute(element);
			this.skipSpaces();
		}
		const selfClosing = this.isAt("/");
		this.skipPast(">");
		if (parent.tag !== "list") {
			if (!selfClosing && !isVoid(name)) {
				this.children(element);
			}
			parent.children.push(element);
		} else if (rowKeyOf(element) !== null) {
			const unread = this.untilEndOfRow();
			// Reading it numbers at most a node for each character.
			this.nextId += unread.length;
			parent.children.push({ ...element, unread });
		} else if (!selfClosing && !isVoid(name)) {
			this.children(element);
		}
	}

	/** Reads up to the end tag of the row whose start tag was read, and past it. */
	private untilEndOfRow(): string {
		const start = this.index;
		let end = this.markup.indexOf(ROW_END, start);
		let inner = this.nextRow(start);
		// Each row in a list in the row ends one of the end tags before the row's own.
		while (inner !== -1 && inner < end) {
			end = this.markup.indexOf(ROW_END, end + ROW_END.length);
			inner = this.nextRow(inner + ROW_START.length);
		}
		if (end === -1) {
			end = this.markup.length;
		}
		this.index = end;
		this.skipPast(">");
		return this.markup.slice(start, end);
	}

	/** Where the next row starts from `from`; -1 for none. */
	private nextRow(from: number): number {
		let found = this.markup.indexOf(ROW_START, from);
		while (found !== -1 && !" >".includes(this.markup.charAt(found + ROW_START.length))) {
			found = this.markup.indexOf(ROW_START, found + ROW_START.length);
		}
		return found;
	}

	private attribute({ attributes, events }: DrawnNode): void {
		const written = this.until(" =/>");
		let text = "";
		if (this.isAt("=")) {
			this.index += 2;
			text = unescaped(this.upTo('"'));
			this.index++;
		}
		if (written === "class" || written === "style") {
			attributes.set(written, text);
			return;
		}
		const name = unmarkedName(written);
		// A name without a mark is there only for Svelte's CSS.
		if (name === null) return;
		if (text === TAG) {
			const event = attributeEvent(name);
			if (event !== null) {
				events.push(event);
			}
			return;
		}
		const json = typedObjectJson(text);
		attributes.set(name, json === null ? untyped(text) : { json });
	}

	/** Reads up to the first of `characters`, or to the end. */
	private until(characters: string): string {
		const start = this.index;
		while (this.index < this.markup.length && !this.isAt(characters)) {
			this.index++;
		}
		return this.markup.slice(start, this.index);
	}

	/** Reads up to `character`, or to the end: for a long stretch, at once. */
	private upTo(character: string): string {
		const start = this.index;
		const found = this.markup.indexOf(character, start);
		this.index = found === -1 ? this.markup.length : found;
		return this.markup.slice(start, this.index);
	}

	private isAt(characters: string): boolean {
		return this.index < this.markup.length && characters.includes(this.markup.charAt(this.index));
	}

	private skipSpaces(): void {
		while (this.isAt(" ")) {
			this.index++;
		}
	}

	private skipPast(text: string): void {
		const found = this.markup.indexOf(text, this.index);
		this.index = found === -1 ? this.markup.length : found + text.length;
	}
}

function drawnNode(id: number, tag: string, text: string): DrawnNode {
	return { id, tag, text, attributes: new Map(), events: [], children: [], unread: "" };
}

/** HTML's void elements, which Svelte's server writes without an end tag. */
function isVoid(tag: string): boolean {
	switch (tag) {
		case "area":
		case "base":
		case "br":
		case "col":
		case "command":
		case "embed":
		case "hr":
		case "img":
		case "input":
		case "keygen":
		case "link":
		case "meta":
		case "param":
		case "source":
		case "track":
		case "wbr":
			return true;
		default:
			return false;
	}
}

/** Svelte's server escapes `&` and `<` in texts, and `"` too in attributes. */
function unescaped(text: string): string {
	if (!text.includes("&")) return text;
	return text
		.replace(/&lt;/g, "<")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, "&");
}
