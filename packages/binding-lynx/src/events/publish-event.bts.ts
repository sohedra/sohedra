import type { ElementTreeBackground } from "../elements/element-tree.bts.ts";
import { isOwnInput, readHandlerName } from "../elements/event-names.ts";
import { isInput } from "../elements/tags.ts";

/**
 * Runs the handlers Lynx sent `data` to by `name`, in the order Svelte added them. One that throws is
 * reported and the rest run. An element that has left the page since hears nothing.
 */
export function publishEvent(
	tree: ElementTreeBackground,
	name: string,
	data: unknown,
	report: (error: unknown) => void,
): void {
	const { id, key } = readHandlerName(name);
	const element = tree.element(id);
	if (element !== undefined && isInput(element.tag) && isOwnInput(key)) {
		// Boundary: Lynx's `input` event (`LynxUIBaseInput.kt`, `LynxUIBaseInput.m`).
		const { detail } = data as { readonly detail: { readonly value: string } };
		tree.inputHas(element, detail.value);
	}
	// A copy: a handler may add or remove others.
	const handlers = [...(element?.listening.get(key)?.handlers ?? [])];
	for (const handler of handlers) {
		try {
			handler.call(element, data);
		} catch (error) {
			report(error);
		}
	}
}
