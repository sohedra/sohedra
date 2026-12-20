/** A Lynx context proxy (`lynx.getEngine()` and the like), typed by the events it carries. */
export interface ContextProxy<Events> {
	/** Adds `listener` for the events of `type` this context receives. */
	addEventListener<Type extends keyof Events & string>(
		type: Type,
		listener: (event: { readonly data: Events[Type] }) => void,
	): void;
	/** Removes `listener`, the same function `addEventListener` was given. */
	removeEventListener<Type extends keyof Events & string>(
		type: Type,
		listener: (event: { readonly data: Events[Type] }) => void,
	): void;
	/** Sends `event` to the context this proxy stands for, and says whether it was canceled. */
	dispatchEvent(event: { readonly type: string; readonly data: unknown }): DispatchEventResult;
	/** Sends `message` to that context as a `"message"` event. */
	postMessage(message: unknown): void;
}

/** The events of a proxy the binding doesn't listen to: any name, any data. */
export type UntypedEvents = Record<string, unknown>;

/**
 * 0: not canceled; 1: canceled by a handler; 2: canceled by the default handler; 3: canceled before
 * it was dispatched.
 */
export type DispatchEventResult = 0 | 1 | 2 | 3;
