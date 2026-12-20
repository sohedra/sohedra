/**
 * The global event emitter, `lynx.getJSModule("GlobalEventEmitter")`: events the host sends the
 * page, such as the keyboard's (`js_libraries/lynx-core/src/modules/event/eventEmitter.ts`).
 */
export interface GlobalEventEmitter {
	/** Adds `listener` for `eventName`, called with `context` as `this` when one is given. */
	addListener(eventName: string, listener: (...args: never[]) => void, context?: object): void;
	/** Removes the first `listener` added for `eventName`. */
	removeListener(eventName: string, listener: (...args: unknown[]) => void): void;
	/** Removes every listener of `eventName`, or of every event without one. */
	removeAllListeners(eventName?: string): void;
	/** Calls each listener of `eventName` with the items of `args` as its arguments. */
	emit(eventName: string, args: readonly unknown[]): void;
	/** Calls each listener of `eventName` with `args` as its arguments. */
	toggle(eventName: string, ...args: unknown[]): void;
	/** Calls each listener of `eventName` with `params`, parsed first when it is JSON text. */
	trigger(eventName: string, params: string | Record<string, unknown>): void;
}
