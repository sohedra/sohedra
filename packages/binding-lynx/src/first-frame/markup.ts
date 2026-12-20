import { inputText, isInputText } from "../elements/attribute-values.ts";
import type { SendableValue } from "../elements/attribute-values.ts";
import { attributeEvent } from "../elements/event-names.ts";
import type { LynxEvent } from "../elements/event-names.ts";
import { Op, ROOT_ID, writeAttribute, writeOp } from "../elements/ops.ts";
import type { UnreadPiece } from "../elements/ops.ts";
import { isInput, isTextElement, lynxTag } from "../elements/tags.ts";
import { isRowAttribute, rowKeyOf } from "../lists/row-attributes.ts";
import { TAG, typedObjectJson, unmarkedName, untyped } from "./typed-values.ts";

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
 * Reads the server copy's markup. Elements and texts are numbered from `firstId` in document order,
 * a text only inside a text element, so both threads number them alike. What can't show in a list
 * is left out, and what a list's row holds is left unread.
 */
export function readMarkup(markup: string, firstId: number): DrawnPage {
	const reader = new MarkupReader(markup, firstId);
	return { root: reader.contents(ROOT_ID, "page"), nextId: reader.nextId };
}

/** What a list's row holds, read from its markup. */
export function readRow({ id, tag, unread }: DrawnNode): DrawnNode[] {
	return new MarkupReader(unread, id + 1).contents(id, tag).children;
}

/** The ops that make what `page` holds, in the order the background's mount writes them. */
export function drawnOps(page: DrawnNode): unknown[] {
	const ops: unknown[] = [];
	writeChildren(page, page.children, ops);
	return ops;
}

function writeChildren(parent: DrawnNode, children: readonly DrawnNode[], ops: unknown[]): void {
	for (const child of children) {
		if (parent.tag === "list") {
			writeOp(ops, Op.Row, child.id, unreadPiece(child));
			for (const [name, value] of child.attributes) {
				if (isRowAttribute(name)) {
					writeAttribute(ops, child.id, name, value);
				}
			}
		} else {
			writeNode(child, ops);
			writeChildren(child, child.children, ops);
		}
		writeOp(ops, Op.Insert, parent.id, child.id, 0);
	}
}

function unreadPiece(row: DrawnNode): UnreadPiece {
	return {
		size: row.unread.length,
		read() {
			const ops: unknown[] = [];
			const { id, tag, events } = row;
			const attributes = [...row.attributes].filter(([name]) => !isRowAttribute(name));
			writeNode({ id, tag, text: "", attributes, events }, ops);
			writeChildren(row, readRow(row), ops);
			return ops;
		},
	};
}

/** Writes `node` without what it holds. */
function writeNode(
	{
		id,
		tag,
		text,
		attributes,
		events,
	}: Pick<DrawnNode, "id" | "tag" | "text" | "events"> & {
		readonly attributes: Iterable<readonly [name: string, value: SendableValue]>;
	},
	ops: unknown[],
): void {
	if (tag === "") {
		writeOp(ops, Op.CreateText, id, text);
	} else {
		writeOp(ops, Op.CreateElement, id, tag);
	}
	for (const [name, value] of attributes) {
		if (!isInput(tag) || !isInputText(name)) {
			writeAttribute(ops, id, name, value);
		}
	}
	const firstText = isInput(tag) ? inputText(new Map(attributes)) : "";
	if (firstText !== "") {
		writeAttribute(ops, id, "default-value", firstText);
	}
	for (const { bindType, name } of events) {
		writeOp(ops, Op.Listen, id, bindType, name);
	}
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
				const text = this.until("<");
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
			text = unescaped(this.until('"'));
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
