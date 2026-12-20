import { errorFromThrown } from "./messages.ts";
import type { ReplyMessage } from "./messages.ts";

/** A call made of the other thread: its id goes with the request, its answer comes with the reply. */
export interface Call {
	readonly id: number;
	readonly answer: Promise<unknown>;
}

interface Waiting {
	resolve(value: unknown): void;
	reject(error: Error): void;
}

/** One mount's calls the other thread hasn't answered. When the mount ends, none can be. */
export class WaitingCalls {
	private nextId = 1;
	private readonly waiting = new Map<number, Waiting>();
	private ended = false;

	make(): Call {
		const id = this.nextId++;
		const answer = new Promise<unknown>((resolve, reject) => {
			if (this.ended) {
				reject(pageGoneError());
			} else {
				this.waiting.set(id, { resolve, reject });
			}
		});
		return { id, answer };
	}

	settle(reply: ReplyMessage): void {
		const waiting = this.waiting.get(reply.call);
		if (waiting === undefined) return;
		this.waiting.delete(reply.call);
		if (reply.ok) {
			waiting.resolve(reply.json === undefined ? undefined : JSON.parse(reply.json));
		} else {
			waiting.reject(errorFromThrown(reply.error));
		}
	}

	/** The mount ended: every waiting call is rejected, and so is every call made after. */
	abandon(): void {
		this.ended = true;
		for (const waiting of this.waiting.values()) {
			waiting.reject(pageGoneError());
		}
		this.waiting.clear();
	}
}

/** What a call rejects with when its mount ended before the other thread answered. */
export function pageGoneError(): Error {
	return new Error("The page is gone: the call can't be answered.");
}
