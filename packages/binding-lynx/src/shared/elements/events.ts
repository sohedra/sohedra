import type { EventBindType } from "../lynx/lynx.ts";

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

/** The event as text, the same for equal events. */
export function eventKey({ bindType, name }: LynxEvent): string {
	return `${bindType}:${name}`;
}

/** Whether an input's event with the key `key` says what the user typed in it; a global one is of any input. */
export function isOwnInput(key: string): boolean {
	return key === "bindEvent:input" || key === "catchEvent:input";
}

/** What a handler's name says: the run's number, the element's id and the event's key. */
export interface HandlerName {
	readonly run: number;
	readonly id: number;
	readonly key: string;
}

/** The name Lynx sends the background with an event. */
export function handlerName(run: number, id: number, event: LynxEvent): string {
	return `${run}:${id}:${eventKey(event)}`;
}

/** What is in a name `handlerName` gave. */
export function readHandlerName(name: string): HandlerName {
	const [run, id, ...key] = name.split(":");
	return { run: Number(run), id: Number(id), key: key.join(":") };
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
