import type { JsonValue, SendableValue } from "../../shared/elements/attributes.ts";
import type { BackgroundFunction, RefHandle } from "../../shared/main-thread-function.ts";
import { refuseElement } from "./tree-node.ts";

/** A value for the main thread's functions, with what in it the background keeps or follows. */
export interface MainThreadValue extends JsonValue {
	/** The background functions in it, which the background keeps while an element has the value. */
	readonly sent: readonly BackgroundFunction[];
	/** The main-thread refs in it, whose end the main thread is told of. */
	readonly refs: readonly RefHandle[];
}

/** A value that can't cross to the main thread. */
export interface UnsendableValue {
	/** The value's type, or what JSON said of an object. */
	readonly unsendable: string;
}

/** An attribute's value as an element holds it. */
export type AttributeValue = MainThreadValue | SendableValue | UnsendableValue;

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
		const json: string | undefined = JSON.stringify(value, refuseElement);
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
