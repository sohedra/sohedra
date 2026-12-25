import type { HandlerName } from "../../shared/elements/events.ts";
import { guard } from "../../shared/page/report.ts";
import type { LynxEventTarget } from "../../types/markup.ts";
import type { BackgroundLynx } from "../lynx/lynx.ts";
import { ElementNode } from "./element-node.ts";
import type { ElementTreeBackground } from "./element-tree.ts";

/**
 * Runs the handlers Lynx sent `data` to, in the order Svelte added them, with the elements themselves
 * as the event's `target` and `currentTarget`. One that throws is reported and the rest run. An
 * element that has left the page since hears nothing.
 */
export function publishEvent(
	tree: ElementTreeBackground,
	{ id, key }: HandlerName,
	data: unknown,
	lynx: Pick<BackgroundLynx, "reportError">,
): void {
	const element = tree.element(id);
	if (element === undefined) return;
	tree.inputTexts.typed(element, key, data);
	// Boundary: every event Lynx sends an element's handler is an object with these.
	const sent = data as {
		readonly target?: LynxEventTarget;
		readonly currentTarget?: LynxEventTarget;
	};
	const event = {
		...sent,
		target: sent.target && named(tree.elementByUid(sent.target.uid), sent.target),
		currentTarget: named(element, sent.currentTarget),
	};
	// A copy: a handler may add or remove others.
	const handlers = [...(element.listening.get(key)?.handlers ?? [])];
	for (const handler of handlers) {
		guard(lynx, () => handler.call(element, event));
	}
}

/**
 * `element`, with what Lynx says of it. One that left the page while the event was on its way is
 * another element, which isn't on the page either.
 */
function named(element: ElementNode | undefined, target: LynxEventTarget | undefined): ElementNode {
	const node = element ?? new ElementNode("element");
	if (target !== undefined) {
		node.heard(target);
	}
	return node;
}
