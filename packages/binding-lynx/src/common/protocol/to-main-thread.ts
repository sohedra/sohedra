import type { Received } from "./stamp.ts";

/** The main thread's global the background calls by name (`callLepusMethod`) with each message. */
export const TO_MAIN_THREAD_METHOD = "sohedraLynxPatch";

/** The params `callLepusMethod` passes that function: the message as text. */
export interface ToMainThreadParams {
	/** The message, as JSON text. */
	readonly data: string;
}

export function encodeToMainThread(message: object, mount: number): ToMainThreadParams {
	return { data: JSON.stringify({ ...message, mount }) };
}

export function decodeToMainThread(params: ToMainThreadParams): Received {
	// Boundary: the text is what `encodeToMainThread` wrote on the other thread.
	return JSON.parse(params.data) as Received;
}

/** The main thread's global the background calls with a lazy bundle it has loaded. */
export const TAKE_BUNDLE_METHOD = "sohedraLynxTakeBundle";

export interface TakeBundleParams {
	readonly url: string;
}
