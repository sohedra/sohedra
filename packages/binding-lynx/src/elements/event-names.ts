import type { EventBindType } from "../common/lynx/event-bind-type.ts";

/** An event as Lynx binds it: how it listens, and the event's name. */
export interface LynxEvent {
	readonly bindType: EventBindType;
	readonly name: string;
}

/** The event Svelte listens to as `type`: `tap`, `catchtap`, `globaltap`. A global one has no capture. */
export function lynxEvent(type: string, capture: boolean): LynxEvent {
	const global = /^global(.+)$/.exec(type)?.[1];
	if (global !== undefined) return { bindType: "global-bindEvent", name: lynxName(global) };
	const caught = /^catch(.+)$/.exec(type)?.[1];
	if (caught !== undefined) {
		return { bindType: capture ? "capture-catch" : "catchEvent", name: lynxName(caught) };
	}
	return { bindType: capture ? "capture-bind" : "bindEvent", name: lynxName(type) };
}

/** The event of the attribute `attribute` (`ontapcapture`), as Svelte's client reads it; `null` for no event. */
export function attributeEvent(attribute: string): LynxEvent | null {
	if (!attribute.startsWith("on")) return null;
	const type = attribute.slice("on".length);
	const capture = type.endsWith("capture");
	return lynxEvent(capture ? type.slice(0, -"capture".length) : type, capture);
}

const MAIN_THREAD = "main-thread:";

/** Whether an attribute is for the main thread's functions: `main-thread:ontap`. */
export function isForMainThread(attribute: string): boolean {
	return attribute.startsWith(MAIN_THREAD);
}

/** The attribute that gives a main-thread ref its element. */
export const MAIN_THREAD_REF = "main-thread:ref";

/** The attribute that gives an element its gestures. */
export const MAIN_THREAD_GESTURE = "main-thread:gesture";

/** The event of a `main-thread:` attribute; `null` when it names none, as `main-thread:onbindtap`. */
export function mainThreadEvent(attribute: string): LynxEvent | null {
	const event = attributeEvent(attribute.slice(MAIN_THREAD.length));
	return event?.name.startsWith("bind") === true ? null : event;
}

/** The attribute an app writes to listen to `event`: `ontap`. */
export function attributeOf({ bindType, name }: LynxEvent): string {
	switch (bindType) {
		case "bindEvent":
			return `on${name}`;
		case "catchEvent":
			return `oncatch${name}`;
		case "capture-bind":
			return `on${name}capture`;
		case "capture-catch":
			return `oncatch${name}capture`;
		case "global-bindEvent":
			return `onglobal${name}`;
	}
}

/** The attribute to write for one in Lynx's own spelling (`bindtap`), or `null` for any other. */
export function eventAttribute(attribute: string): string | null {
	const match = /^(capture-|global-)?(bind|catch):?(.+)$/.exec(attribute);
	if (match === null) return null;
	const [, phase, kind, name = ""] = match;
	const event = `${kind === "catch" ? "catch" : ""}${name.toLowerCase()}`;
	if (phase === "global-") return `onglobal${event}`;
	return phase === "capture-" ? `on${event}capture` : `on${event}`;
}

/** The event as text, the same for equal events. */
export function eventKey({ bindType, name }: LynxEvent): string {
	return `${bindType}:${name}`;
}

/** Whether an input's event with the key `key` says what the user typed in it; a global one is of any input. */
export function isOwnInput(key: string): boolean {
	return key === "bindEvent:input" || key === "catchEvent:input";
}

/** The name Lynx sends the background with an event: the element's id, then the event. */
export function handlerName(id: number, event: LynxEvent): string {
	return `${id}:${eventKey(event)}`;
}

/** The id and the event's key in a name `handlerName` gave. */
export function readHandlerName(name: string): { readonly id: number; readonly key: string } {
	const end = name.indexOf(":");
	return { id: Number(name.slice(0, end)), key: name.slice(end + 1) };
}

/** Lynx's name for an event an app writes in lowercase: only `<markdown>`'s have capitals. */
function lynxName(name: string): string {
	switch (name) {
		case "animationstep":
			return "animationStep";
		case "drawend":
			return "drawEnd";
		case "drawstart":
			return "drawStart";
		case "imagetap":
			return "imageTap";
		case "parseend":
			return "parseEnd";
		case "textclick":
			return "textClick";
		default:
			return name;
	}
}
