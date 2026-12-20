/** What the background's page sends the main thread each time it sends. */
export interface Patch {
	/** What changed, in the order it was queued: element ops. */
	readonly ops: readonly unknown[];
	/** The patch shows the page's new data: the main thread flushes it with `triggerDataUpdated`. */
	readonly dataUpdated?: true;
	/** The mount failed before its first patch: nothing of the mount follows. */
	readonly notStarted?: true;
}

/** The first frame is on screen, or failed to draw: the background takes it over. */
export interface DrawnMessage {
	readonly t: "drawn";
	/** The markup the frame was drawn from; empty when it failed. */
	readonly markup: string;
}

/** The background is to write these rows of the mount's lists whole, by their ids. */
export interface RowsMessage {
	readonly t: "rows";
	readonly ids: readonly number[];
}

/** Lynx asked for these rows of the first frame, by their ids: they are made as it drew them. */
export interface RowsMadeMessage {
	readonly t: "rowsMade";
	readonly ids: readonly number[];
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
	| RowsMessage;

/** An error as it crosses the threads. */
export interface ThrownError {
	/** The error's `name`, or `"Error"` for a thrown value that isn't one. */
	readonly name: string;
	/** The error's `message`, or the thrown value as text. */
	readonly message: string;
}

/** A thread's answer to the other's call `call` of the mount the message is stamped with. */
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

export function replyMessage(call: number, answer: CallAnswer): ReplyMessage {
	if (!answer.ok) return { t: "reply", call, ok: false, error: thrownError(answer.error) };
	try {
		// Boundary: `JSON.stringify` gives `undefined` for a function, as its types omit.
		const json = JSON.stringify(answer.value) as string | undefined;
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
