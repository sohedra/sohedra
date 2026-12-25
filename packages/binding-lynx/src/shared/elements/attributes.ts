import { Op, writeOp } from "../messages/ops.ts";
import type { PlainValue } from "../messages/ops.ts";
import { attributeEvent } from "./events.ts";
import type { LynxEvent } from "./events.ts";
import { isRowAttribute } from "./list.ts";
import { isInput } from "./tags.ts";

// An attribute's name decides which op sets it, and both threads write those ops: the background's
// tree, and the main thread's first frame. So the kinds, the op writer and the texts are here.

/** An object as JSON text, made when it was set: the main thread gets it as it was then. */
export interface JsonValue {
	readonly json: string;
}

/** An attribute's value as the main thread gets it. */
export type SendableValue = PlainValue | JsonValue;

const MAIN_THREAD = "main-thread:";

/** Whether an attribute is for the main thread's functions: `main-thread:ontap`. */
export function isForMainThread(attribute: string): boolean {
	return attribute.startsWith(MAIN_THREAD);
}

/** The attribute that gives a main-thread ref its element. */
const MAIN_THREAD_REF = "main-thread:ref";

/** The attribute that gives an element its gestures. */
const MAIN_THREAD_GESTURE = "main-thread:gesture";

/** The event of a `main-thread:` attribute; `null` when it names none, as `main-thread:onbindtap`. */
export function mainThreadEvent(attribute: string): LynxEvent | null {
	const event = attributeEvent(attribute.slice(MAIN_THREAD.length));
	return event?.name.startsWith("bind") === true ? null : event;
}

/** What an attribute's name means on an element: the part of the binding that takes its value. */
export type AttributeKind =
	| "plain"
	| "main-thread-event"
	| "ref"
	| "gesture"
	| "row"
	| "field-text"
	| "unused";

/** The kind of the attribute `name` on a `tag` element; `isRow` says that the element is a list's row. */
export function attributeKind(name: string, tag: string, isRow: boolean): AttributeKind {
	if (name === MAIN_THREAD_REF) return "ref";
	if (name === MAIN_THREAD_GESTURE) return "gesture";
	if (isForMainThread(name)) return "main-thread-event";
	if (isRow && isRowAttribute(name)) return "row";
	if (isInput(tag) && isInputText(name)) return "field-text";
	// Lynx sorts rows by it to share their elements, and a row's elements never go to another row.
	return name === "reuse-identifier" ? "unused" : "plain";
}

/**
 * Adds the op that sets the attribute, for the kind it has. A field's text is no attribute to Lynx:
 * `SetFirstValue` and `SetValue` carry it.
 */
export function writeAttribute(
	ops: unknown[],
	id: number,
	kind: AttributeKind,
	name: string,
	value: SendableValue,
): void {
	switch (kind) {
		case "main-thread-event": {
			const event = mainThreadEvent(name);
			// The background tells the app of a name that is no event.
			if (event !== null) {
				writeOp(ops, Op.SetMainThreadEvent, id, event.bindType, event.name, jsonText(value));
			}
			return;
		}
		case "ref":
			writeOp(ops, Op.SetMainThreadRef, id, jsonText(value));
			return;
		case "gesture":
			writeOp(ops, Op.SetGesture, id, jsonText(value));
			return;
		case "row":
			writeOp(ops, Op.SetRowAttribute, id, name, isJson(value) ? parsed(value.json) : value);
			return;
		case "field-text":
		case "unused":
			return;
		case "plain":
			if (isJson(value)) {
				writeOp(ops, Op.SetAttributeJson, id, name, value.json);
			} else {
				writeOp(ops, Op.SetAttribute, id, name, value);
			}
	}
}

function isJson(value: SendableValue): value is { readonly json: string } {
	return typeof value === "object" && value !== null;
}

/** The value as JSON text for the main thread's functions to read; `null` for none. */
function jsonText(value: SendableValue): string | null {
	if (value === null) return null;
	return isJson(value) ? value.json : JSON.stringify(value);
}

function parsed(json: string): unknown {
	return JSON.parse(json);
}

/** An attribute's value as text, as the DOM gives it; an object or no value has none. */
export function attributeText(value: unknown): string | null {
	switch (typeof value) {
		case "string":
			return value;
		case "number":
		case "boolean":
			return String(value);
		default:
			return null;
	}
}

/** Whether the attribute is a field's text: the app's `value`, or Lynx's own name for the first one. */
function isInputText(name: string): boolean {
	return name === "value" || name === "default-value";
}

/** The text a field with `attributes` starts with. */
export function inputText(attributes: ReadonlyMap<string, unknown>): string {
	const text = attributeText(attributes.get("value"));
	return text ?? attributeText(attributes.get("default-value")) ?? "";
}

/** The text the UI method `setValue` leaves in a field, given `params`. */
export function textIn(params: object): string {
	return "value" in params && typeof params.value === "string" ? params.value : "";
}
