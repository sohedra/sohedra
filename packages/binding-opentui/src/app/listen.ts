import type { EventEmitter } from "node:events";

/** What a handler gets: a key or a paste can be stopped. */
type EmitterEvent = { readonly propagationStopped?: boolean } | undefined;

/** An object for each call of `listen`: two components may give the same function. */
interface Listener {
	readonly handler: (event: never) => void;
}

/** The one listener an emitter has for an event, and the handlers it calls. */
interface SharedListener {
	readonly handlers: Set<Listener>;
	readonly dispatch: (event: EmitterEvent) => void;
}

const listeners = new WeakMap<EventEmitter, Map<string, SharedListener>>();

/**
 * Calls `handler` on each `event` of `emitter`, after those that came before it, until the function
 * it returns is called. All of them share one listener: Node.js warns of a leak at the eleventh, and
 * a list may have a hundred items that listen.
 */
export function listen<Event>(
	emitter: EventEmitter,
	event: string,
	handler: (event: Event) => void,
): () => void {
	const { handlers, dispatch } = sharedListener(emitter, event);
	const listener: Listener = { handler };
	if (handlers.size === 0) {
		emitter.on(event, dispatch);
	}
	handlers.add(listener);
	return () => {
		handlers.delete(listener);
		if (handlers.size === 0) {
			emitter.off(event, dispatch);
		}
	};
}

function sharedListener(emitter: EventEmitter, event: string): SharedListener {
	let ofEmitter = listeners.get(emitter);
	if (ofEmitter === undefined) {
		ofEmitter = new Map();
		listeners.set(emitter, ofEmitter);
	}
	let shared = ofEmitter.get(event);
	if (shared === undefined) {
		const handlers = new Set<Listener>();
		shared = { handlers, dispatch: (given) => callAll(handlers, event, given) };
		ofEmitter.set(event, shared);
	}
	return shared;
}

/** Calls the handlers as OpenTUI calls the listeners of a key: until one stops the event. */
function callAll(handlers: ReadonlySet<Listener>, name: string, event: EmitterEvent): void {
	// One that this event brings, as a dialog's does, waits for the next.
	const listeners = [...handlers];
	for (const listener of listeners) {
		// One before it may have unmounted its component.
		if (!handlers.has(listener)) continue;
		const { handler } = listener;
		try {
			// Boundary: `listen` took the handler for this event, whose type the emitter does not tell.
			handler(event as never);
		} catch (error) {
			// The handlers of other components still run.
			console.error(`Error in a handler of ${name}:`, error);
		}
		if (event?.propagationStopped === true) return;
	}
}
