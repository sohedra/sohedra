/** What the background's page sends the main thread each time it sends. */
export interface Patch {
	/** What changed, in the order it was queued: element ops. */
	readonly ops: readonly unknown[];
	/** The patch shows the page's new data: the main thread flushes it with `triggerDataUpdated`. */
	readonly dataUpdated?: true;
	/** The run failed before its first patch: nothing of the run follows. */
	readonly notStarted?: true;
}

/** The first frame is on screen, or failed to draw: the background takes it over. */
export interface DrawnMessage {
	readonly t: "drawn";
	/** The markup the frame was drawn from; empty when it failed. */
	readonly markup: string;
}

/** The background is to write these rows of the run's lists whole, by their ids. */
export interface RowsMessage {
	readonly t: "rows";
	readonly ids: readonly number[];
}

/** Lynx asked for these rows of the first frame, by their ids: they are made as it drew them. */
export interface RowsMadeMessage {
	readonly t: "rowsMade";
	readonly ids: readonly number[];
}

/** Lynx has new elements, by its number for each, which its events name them by. */
export interface UidsMessage {
	readonly t: "uids";
	/** `UidRuns` as numbers. */
	readonly runs: readonly number[];
	/** These are all there are, in place of those told before. */
	readonly all?: true;
}

/** A main-thread function calls one the background gave it, by its id. */
export interface CallMessage {
	readonly t: "call";
	readonly call: number;
	readonly function: number;
	/** The list of arguments, as JSON text. */
	readonly args: string;
}

/** No main-thread function has these of the background's, which each was asked for once. */
export interface FreedMessage {
	readonly t: "freed";
	readonly ids: readonly number[];
}

/** What the main thread's page sends the background. */
export type ToBackgroundMessage =
	| CallMessage
	| DrawnMessage
	| FreedMessage
	| ReplyMessage
	| RowsMadeMessage
	| RowsMessage
	| UidsMessage;

/** A message as it arrives: `run` is the number of the run that sent it. */
export interface Received {
	readonly run: number;
	readonly [key: string]: unknown;
}

/** The main thread's global the background calls by name (`callLepusMethod`) with each message. */
export const TO_MAIN_THREAD_METHOD = "sohedraLynxPatch";

/** The params `callLepusMethod` passes that function: the message as text. */
export interface ToMainThreadParams {
	/** The message, as JSON text. */
	readonly data: string;
}

export function encodeToMainThread(message: object, run: number): ToMainThreadParams {
	return { data: JSON.stringify({ ...message, run }) };
}

export function decodeToMainThread(params: ToMainThreadParams): Received {
	// Boundary: the text is what `encodeToMainThread` wrote on the other thread.
	return JSON.parse(params.data) as Received;
}

/** The type of the event the main thread dispatches on the background's JS context. */
export const TO_BACKGROUND_EVENT = "@sohedra/svelte-lynx:message";

/** That event, with the message as text. */
export interface ToBackgroundEvent {
	/** The event's type, the same for every message. */
	readonly type: typeof TO_BACKGROUND_EVENT;
	/** The message, as JSON text. */
	readonly data: string;
}

export function encodeToBackground(message: object, run: number): ToBackgroundEvent {
	return { type: TO_BACKGROUND_EVENT, data: JSON.stringify({ ...message, run }) };
}

export function decodeToBackground(event: { readonly data: unknown }): Received {
	// Boundary: the text is what `encodeToBackground` wrote on the other thread.
	return JSON.parse(String(event.data)) as Received;
}

// The answer to a call: a message to the background, an op of the patch to the main thread.

/** An error as it crosses the threads. */
export interface ThrownError {
	/** The error's `name`, or `"Error"` for a thrown value that isn't one. */
	readonly name: string;
	/** The error's `message`, or the thrown value as text. */
	readonly message: string;
}

/** A thread's answer to the other's call `call` of the run the message is stamped with. */
export type ReplyMessage =
	| {
			readonly t: "reply";
			readonly call: number;
			readonly ok: true;
			/** The value as JSON text; none for what JSON leaves out, as `undefined`. */
			readonly json?: string;
	  }
	| { readonly t: "reply"; readonly call: number; readonly ok: false; readonly error: ThrownError };

/** How a call ended on the thread it was made of: its value, or what it threw. */
export type CallAnswer =
	| { readonly ok: true; readonly value: unknown }
	| { readonly ok: false; readonly error: unknown };

/** `replacer` is for `JSON.stringify`: it throws for a value that must stay on this thread. */
export function replyMessage(
	call: number,
	answer: CallAnswer,
	replacer?: (key: string, value: unknown) => unknown,
): ReplyMessage {
	if (!answer.ok) return { t: "reply", call, ok: false, error: thrownError(answer.error) };
	try {
		// Boundary: `JSON.stringify` gives `undefined` for a function, as its types omit.
		const json = JSON.stringify(answer.value, replacer) as string | undefined;
		return json === undefined
			? { t: "reply", call, ok: true }
			: { t: "reply", call, ok: true, json };
	} catch (error) {
		return { t: "reply", call, ok: false, error: thrownError(error) };
	}
}

/** The error another thread threw, made again on this one. */
export function errorFromThrown(thrown: ThrownError): Error {
	const error = new Error(thrown.message);
	error.name = thrown.name;
	return error;
}

function thrownError(error: unknown): ThrownError {
	if (!(error instanceof Error)) return { name: "Error", message: String(error) };
	return { name: error.name, message: error.message };
}

// The call that hands the main thread a lazy bundle. It is the app's, not of one run.

/** The main thread's global the background calls with a lazy bundle it has loaded. */
export const TAKE_BUNDLE_METHOD = "sohedraLynxTakeBundle";

export interface TakeBundleParams {
	readonly url: string;
}
