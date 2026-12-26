import type { LynxEvent } from "../../shared/elements/events.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";

/**
 * Lynx's other name for an event: Android and Harmony send an overlay's `requestclose`, iOS and the
 * desktop send `onRequestClose`, which is then the event's `type`.
 * @workaround overlay-close-name kind=lynx-bug delete-when="every platform names an overlay's close request `requestclose`"
 */
const OTHER_NAMES: ReadonlyMap<string, string> = new Map([["requestclose", "onRequestClose"]]);

/** Binds `bound` to `event` of `element`, under each name Lynx sends the event by. */
export function addEvent(
	lynx: Pick<ElementFunctions, "__AddEvent">,
	element: EngineElement,
	{ bindType, name }: LynxEvent,
	bound: Parameters<ElementFunctions["__AddEvent"]>[3],
): void {
	lynx.__AddEvent(element, bindType, name, bound);
	const other = OTHER_NAMES.get(name);
	if (other !== undefined) {
		lynx.__AddEvent(element, bindType, other, bound);
	}
}
