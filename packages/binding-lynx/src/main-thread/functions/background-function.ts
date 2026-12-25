import type { CallMessage, FreedMessage } from "../../shared/messages/messages.ts";
import type { WaitingCalls } from "../../shared/messages/waiting-calls.ts";

/** The build puts a function's handle in its place, so `run` is one unless it is given elsewhere. */
export function runOnBackground(run: unknown): (...args: unknown[]) => Promise<unknown> {
	if (!(run instanceof BackgroundHandle)) {
		throw new TypeError(
			"Call runOnBackground in a main-thread function, with the function itself.",
		);
	}
	return (...args) => run.call(args);
}

/** A background function as the main-thread function that gives it to `runOnBackground` has it. */
export class BackgroundHandle {
	private readonly send: (id: number, args: string) => Promise<unknown>;
	/** `null` for one of the first frame. */
	private readonly id: number | null;
	/** The background's, which took the place of the first frame's. */
	private own: BackgroundHandle | null = null;
	/** The first frame's calls, until the background has the page. */
	private waiting: ((own: BackgroundHandle | null) => void)[] | null = null;

	constructor(id: number | null, send: (id: number, args: string) => Promise<unknown>) {
		this.id = id;
		this.send = send;
		if (id === null) {
			this.waiting = [];
		}
	}

	/** Calls the function with `args`, which cross as they are now. */
	async call(args: readonly unknown[]): Promise<unknown> {
		const json = JSON.stringify(args);
		if (this.id !== null) return this.send(this.id, json);
		const { waiting } = this;
		const own =
			waiting === null
				? this.own
				: await new Promise<BackgroundHandle | null>((resolve) => waiting.push(resolve));
		if (own === null || own.id === null) {
			throw new Error("The background has no such function: the page changed before it was ready.");
		}
		return own.send(own.id, json);
	}

	/** Has `own` called from now, and for the calls that wait; `null` for none. */
	handTo(own: BackgroundHandle | null): void {
		const { waiting } = this;
		if (waiting === null) return;
		this.waiting = null;
		this.own = own;
		for (const resolve of waiting) {
			resolve(own);
		}
	}
}

/** How many of a background function's handles are left, and how often the background asked. */
class Handles {
	left = 0;
	asked = 0;
}

export interface BackgroundHandlesDeps {
	/** The run's calls of the background. */
	readonly calls: Pick<WaitingCalls, "make">;
	send(message: CallMessage | FreedMessage): void;
}

/** One run's handles of the background's functions, and its half of the handshake that frees one. */
export class BackgroundHandles {
	private readonly deps: BackgroundHandlesDeps;
	private readonly handles = new Map<number, Handles>();
	private readonly registry = new FinalizationRegistry<number>((id) => this.handleGone(id));
	/** The functions to tell the background of, once the running code is done. */
	private freed: number[] = [];

	constructor(deps: BackgroundHandlesDeps) {
		this.deps = deps;
	}

	/** A handle of the background's function `id`; `null` for one of the first frame. */
	handle(id: number | null): BackgroundHandle {
		const handle = new BackgroundHandle(id, (id, args) => {
			const call = this.deps.calls.make();
			this.deps.send({ t: "call", call: call.id, function: id, args });
			return call.answer;
		});
		if (id !== null) {
			const handles = this.handles.get(id) ?? new Handles();
			this.handles.set(id, handles);
			handles.left++;
			this.registry.register(handle, id);
		}
		return handle;
	}

	/** The background sends its function `id` no more, and asks to hear when no function has it. */
	free(id: number): void {
		const handles = this.handles.get(id);
		if (handles === undefined) {
			this.tellFreed(id);
		} else {
			handles.asked++;
		}
	}

	private handleGone(id: number): void {
		const handles = this.handles.get(id);
		if (handles === undefined) return;
		handles.left--;
		if (handles.left > 0) return;
		this.handles.delete(id);
		for (let count = 0; count < handles.asked; count++) {
			this.tellFreed(id);
		}
	}

	private tellFreed(id: number): void {
		this.freed.push(id);
		if (this.freed.length > 1) return;
		void Promise.resolve().then(() => {
			const ids = this.freed;
			this.freed = [];
			this.deps.send({ t: "freed", ids });
		});
	}
}
