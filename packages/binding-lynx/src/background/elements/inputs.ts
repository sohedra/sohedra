import { inputText, textIn } from "../../shared/elements/attributes.ts";
import { isOwnInput } from "../../shared/elements/events.ts";
import { isInput } from "../../shared/elements/tags.ts";
import type { ElementNode } from "./element-node.ts";

/** A text the background has for a field. */
class KnownText {
	/** `undefined` when Lynx refused the first text there was. */
	text: string | undefined;
	/** Whether it is a `setValue`'s, which Lynx may still refuse. */
	isAsked: boolean;

	constructor(text: string, isAsked: boolean) {
		this.text = text;
		this.isAsked = isAsked;
	}

	/** Lynx refused it: `before` is the field's text still. A later call may go back to this one. */
	refuse(before: KnownText | undefined): void {
		this.text = before?.text;
		this.isAsked = before?.isAsked ?? false;
	}
}

/**
 * The text of each input as the background last had it, by its element's id: an event's, or the
 * app's own. Each writer tells what it saw of an element; whether that is a field is asked here.
 */
export class InputTexts {
	private readonly texts = new Map<number, KnownText>();

	/** The user typed: Lynx sent `data` for `element`'s event `key`. */
	typed(element: ElementNode, key: string, data: unknown): void {
		if (!isInput(element.tag) || !isOwnInput(key)) return;
		// Boundary: Lynx's `input` event (`LynxUIBaseInput.kt`, `LynxUIBaseInput.m`).
		const { detail } = data as { readonly detail: { readonly value: string } };
		this.keep(element, detail.value);
	}

	/**
	 * Code called `element`'s UI method `method` with `params`: `setValue` gives a field its text.
	 * Gives what to run if Lynx refuses, which puts the text from before back; `null` for any other call.
	 */
	invoked(element: ElementNode, method: string, params: object): (() => void) | null {
		if (!isInput(element.tag) || method !== "setValue") return null;
		const before = this.texts.get(element.elementId);
		const asked = new KnownText(textIn(params), true);
		this.texts.set(element.elementId, asked);
		return () => asked.refuse(before);
	}

	/** The first frame drew `element` with `attributes`. */
	drawn(element: ElementNode, attributes: ReadonlyMap<string, unknown>): void {
		if (isInput(element.tag)) {
			this.keep(element, inputText(attributes));
		}
	}

	/**
	 * The app's `value` for `field` is `text` now. Gives the text the background had until now, which
	 * goes to the main thread with it; `null` when nothing is to be sent.
	 */
	written(field: ElementNode, text: string): string | null {
		const known = this.texts.get(field.elementId);
		// Without a listener the user may have changed it since.
		const isSure =
			known?.isAsked !== true && [...field.listening.keys()].some((key) => isOwnInput(key));
		if (isSure && text === (known?.text ?? "")) return null;
		this.keep(field, text);
		return known?.text ?? "";
	}

	/** The text `field` starts with as its Lynx element is made. */
	first(field: ElementNode): string {
		// A row written again has what the user typed in it.
		const text = this.texts.get(field.elementId)?.text ?? inputText(field.attributes);
		this.keep(field, text);
		return text;
	}

	/** The element `id` left the page. */
	forget(id: number): void {
		this.texts.delete(id);
	}

	private keep(field: ElementNode, text: string): void {
		this.texts.set(field.elementId, new KnownText(text, false));
	}
}
