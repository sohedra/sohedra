import type { Received } from "./stamp.ts";

/** The type of the event the main thread dispatches on the background's JS context. */
export const TO_BACKGROUND_EVENT = "@sohedra/lynx:message";

/** The events the background's core context receives from the main thread, by type. */
export interface ToBackgroundEvents {
	/** A message, as JSON text. */
	readonly [TO_BACKGROUND_EVENT]: string;
}

/** That event, with the message as text. */
export interface ToBackgroundEvent {
	/** The event's type, the same for every message. */
	readonly type: typeof TO_BACKGROUND_EVENT;
	/** The message, as JSON text. */
	readonly data: string;
}

export function encodeToBackground(message: object, mount: number): ToBackgroundEvent {
	return { type: TO_BACKGROUND_EVENT, data: JSON.stringify({ ...message, mount }) };
}

export function decodeToBackground(event: { readonly data: unknown }): Received {
	// Boundary: the text is what `encodeToBackground` wrote on the other thread.
	return JSON.parse(String(event.data)) as Received;
}
