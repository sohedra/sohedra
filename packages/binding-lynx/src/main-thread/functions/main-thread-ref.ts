import { RefHandle, refId } from "../../shared/main-thread-function.ts";
import type { MainThreadRef, RefJson } from "../../shared/main-thread-function.ts";
import type { ElementHandle } from "./main-thread-element.ts";

// The app's modules, and its first frame, make refs. The background's have ids above zero.
let nextDrawnId = -1;

/** Makes the first frame's ref, which the background's takes the place of. */
export function mainThreadRef(initial: unknown = null): MainThreadRef<unknown> {
	return new RefHandle(nextDrawnId--, initial);
}

/** The ref that has an element, as `main-thread:ref` gave it. */
export interface HeldRef {
	readonly ref: SharedRef;
	readonly element: ElementHandle;
}

/** A ref as main-thread functions use it: `current` is the same for all that have the ref. */
export class SharedRef {
	/** Whether the first frame made it. */
	private readonly isDrawn: boolean;
	private shared: { current: unknown };

	constructor(id: number, initial: unknown) {
		this.isDrawn = id < 0;
		this.shared = { current: initial };
	}

	get current(): unknown {
		return this.shared.current;
	}

	set current(value: unknown) {
		this.shared.current = value;
	}

	/** Gives the background's ref what the first frame's has, for as long as either is used. */
	handTo(own: SharedRef): void {
		if (this.isDrawn) {
			own.shared = this.shared;
		}
	}

	/** Lets go of `element`, unless it has another by now. */
	release(element: ElementHandle): void {
		if (this.current === element) {
			this.current = null;
		}
	}

	toJSON(): never {
		throw new Error(
			"A main-thread ref can't go to the background: send what you need of its current.",
		);
	}
}

/** One run's refs, by id: main-thread functions that have the same ref share its `current`. */
export class SharedRefs {
	private readonly refs = new Map<number, SharedRef>();

	/** The ref that `json` stands for. */
	read(json: RefJson): SharedRef {
		const id = refId(json);
		const ref = this.refs.get(id) ?? new SharedRef(id, json.initial);
		this.refs.set(id, ref);
		return ref;
	}

	/** Nothing on the background has the ref `id` anymore, so it comes with no other function. */
	free(id: number): void {
		this.refs.delete(id);
	}
}
