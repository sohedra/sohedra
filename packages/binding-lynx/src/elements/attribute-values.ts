import type { Sent } from "../functions/main-thread-function.ts";

/** A value the main thread gets as it is. */
export type PlainValue = string | number | boolean | null;

/** An object as JSON text, made when it was set: the main thread gets it as it was then. */
export interface JsonValue {
	readonly json: string;
	/** What the background keeps for the main thread while an element has the value. */
	readonly sent?: readonly Sent[];
}

/** A value that can't cross to the main thread. */
export interface UnsendableValue {
	/** The value's type, or what JSON said of an object. */
	readonly unsendable: string;
}

/** An attribute's value as the main thread gets it. */
export type SendableValue = PlainValue | JsonValue;

/** An attribute's value as an element holds it. */
export type AttributeValue = SendableValue | UnsendableValue;

/** What an element holds for `value`, as Svelte set it. */
export function attributeValue(value: unknown): AttributeValue {
	switch (typeof value) {
		case "string":
		case "number":
		case "boolean":
			return value;
		case "undefined":
			return null;
		case "object":
			return value === null ? null : objectValue(value);
		default:
			return { unsendable: typeof value };
	}
}

function objectValue(value: object): JsonValue | UnsendableValue {
	try {
		// `undefined` for an object whose `toJSON` gives none.
		const json: string | undefined = JSON.stringify(value);
		return json === undefined ? { unsendable: "undefined" } : { json };
	} catch (error) {
		return { unsendable: String(error) };
	}
}

/** Whether the main thread would get the same for both. */
export function isSame(one: AttributeValue | undefined, other: AttributeValue): boolean {
	if (one === other) return true;
	if (typeof one !== "object" || typeof other !== "object") return false;
	if (one === null || other === null) return false;
	return isUnsendable(one) === isUnsendable(other) && objectText(one) === objectText(other);
}

function objectText(value: JsonValue | UnsendableValue): string {
	return "json" in value ? value.json : value.unsendable;
}

export function isUnsendable(value: AttributeValue): value is UnsendableValue {
	return typeof value === "object" && value !== null && "unsendable" in value;
}

/** Whether Svelte set a function, which stays on the background. */
export function isFunction(value: AttributeValue): boolean {
	return isUnsendable(value) && value.unsendable === "function";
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
export function isInputText(name: string): boolean {
	return name === "value" || name === "default-value";
}

/** The text a field with `attributes` starts with. */
export function inputText(attributes: ReadonlyMap<string, unknown>): string {
	const text = attributeText(attributes.get("value"));
	return text ?? attributeText(attributes.get("default-value")) ?? "";
}
