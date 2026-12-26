import { eventKey } from "../../shared/elements/events.ts";
import type { LynxEvent } from "../../shared/elements/events.ts";
import {
	functionId,
	isFunctionJson,
	isPlainFunctionJson,
	isRefJson,
	plainFunctionName,
} from "../../shared/main-thread-function.ts";
import type { FunctionJson } from "../../shared/main-thread-function.ts";
import { addEvent } from "../elements/add-event.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";
import type { RunWorklet } from "../lynx/lynx.ts";
import { BackgroundHandles } from "./background-function.ts";
import type { BackgroundHandle, BackgroundHandlesDeps } from "./background-function.ts";
import { ElementHandle } from "./main-thread-element.ts";
import type { MainThreadElementDeps } from "./main-thread-element.ts";
import { SharedRefs, SharedRef } from "./main-thread-ref.ts";
import type { HeldRef } from "./main-thread-ref.ts";

/**
 * A main-thread function's body: given its captured values and what it gives to `runOnBackground`,
 * it gives the function.
 */
export type Body = (captured: object, background: readonly BackgroundHandle[]) => Runnable;

export type Runnable = (...args: unknown[]) => unknown;

// The app's modules define their functions as they load, before there is a page.
const bodies = new Map<string, Body>();

/** The build calls it in the main thread's copy of a module, for each function the module has. */
export function defineMainThreadFunction(id: string, body: Body): void {
	bodies.set(id, body);
}

export interface MainThreadFunctionsDeps extends MainThreadElementDeps {
	readonly lynx: MainThreadElementDeps["lynx"] & Pick<ElementFunctions, "__AddEvent">;
	report(error: unknown): void;
}

/** What Lynx holds for a main-thread function of an element, and gives back with each event. */
export class Listener {
	run: Runnable | null = null;
	/** The binding's own, which stays when the app takes its function away. */
	around: Around | null = null;

	/** What the function gets after the event, from what Lynx calls with after it. */
	state(_: unknown): unknown {
		return undefined;
	}
}

/** Hears `event`, and runs the app's function for it with `run`. Both say what the event stops. */
export type Around = (event: unknown, run: () => number) => number;

/** An element's listeners, by event. */
type Listeners = Map<string, Listener>;

/** Runs the app's main-thread functions: for an event or a gesture, Lynx calls `runWorklet`. */
export class MainThreadFunctions {
	private readonly deps: MainThreadFunctionsDeps;
	private readonly listeners = new WeakMap<EngineElement, Listeners>();

	constructor(deps: MainThreadFunctionsDeps) {
		this.deps = deps;
	}

	/**
	 * Has `element` run `value` for `event`; `null` takes the function away. Lynx keeps the listener,
	 * so another function for the event binds nothing.
	 */
	listen(element: EngineElement, event: LynxEvent, value: unknown): void {
		if (value !== null && typeof value !== "function") {
			throw new Error(`The value for ${event.name} isn't a main-thread function.`);
		}
		const bound = this.listeners.get(element)?.get(eventKey(event));
		handOver(bound?.run, value);
		if (value !== null) {
			// Boundary: `read` made the function.
			this.listener(element, event).run = value as Runnable;
		} else if (bound !== undefined && bound.around !== null) {
			bound.run = null;
		} else {
			this.listeners.get(element)?.delete(eventKey(event));
			this.bind(element, event, null);
		}
	}

	/** Has `around` hear `element`'s `event` from now, whether or not the app has a function for it. */
	hear(element: EngineElement, event: LynxEvent, around: Around): void {
		this.listener(element, event).around = around;
	}

	/** Runs a listener's function. The answer says whether the function stopped the event. */
	readonly runWorklet: RunWorklet = (listener, [event, manager]) => {
		if (!(listener instanceof Listener)) return;
		const run = (): number => this.runFor(listener, event, manager);
		return { eventReturnResult: listener.around?.(event, run) ?? run() };
	};

	private runFor(listener: Listener, event: unknown, manager: unknown): number {
		if (listener.run === null) return 0;
		let stops = 0;
		const given = {
			// Boundary: Lynx gives an event as an object.
			...(event as LynxEventData),
			stopPropagation: () => {
				stops |= STOP_PROPAGATION;
			},
			stopImmediatePropagation: () => {
				stops |= STOP_IMMEDIATE_PROPAGATION;
			},
		};
		Object.assign(given, {
			target: this.elementOf(given.target),
			currentTarget: this.elementOf(given.currentTarget),
		});
		try {
			const returned = listener.run(given, listener.state(manager));
			if (returned instanceof Promise) {
				returned.catch((error: unknown) => this.deps.report(error));
			}
		} catch (error) {
			this.deps.report(error);
		}
		return stops;
	}

	/** `element` is off the page. */
	drop(element: EngineElement): void {
		for (const { run } of this.listeners.get(element)?.values() ?? []) {
			handOver(run, null);
		}
	}

	/** Has `ref`, if any, hold `element` in place of what `held` says the element's ref was. */
	hold(element: EngineElement, held: HeldRef | undefined, ref: unknown): HeldRef | null {
		handOver(held?.ref, ref);
		held?.ref.release(held.element);
		if (!(ref instanceof SharedRef)) return null;
		const own = held?.element ?? new ElementHandle(this.deps, element);
		ref.current = own;
		return { ref, element: own };
	}

	/** What Lynx holds for `element`'s `event`, bound on its first use. */
	private listener(element: EngineElement, event: LynxEvent): Listener {
		const listeners: Listeners = this.listeners.get(element) ?? new Map();
		this.listeners.set(element, listeners);
		const bound = listeners.get(eventKey(event));
		if (bound !== undefined) return bound;
		const listener = new Listener();
		listeners.set(eventKey(event), listener);
		this.bind(element, event, listener);
		return listener;
	}

	/** A `null` value takes away the main thread's listener alone; `null` itself, the background's too. */
	private bind(element: EngineElement, event: LynxEvent, value: Listener | null): void {
		addEvent(this.deps.lynx, element, event, { type: "worklet", value });
	}

	private elementOf(target: EventTarget | undefined): ElementHandle | undefined {
		return target === undefined ? undefined : new ElementHandle(this.deps, target.elementRefptr);
	}
}

/** What an event for the main thread has of its elements (`TouchEventHandler::GetTargetInfo`). */
interface LynxEventData {
	readonly target?: EventTarget;
	readonly currentTarget?: EventTarget;
}

interface EventTarget {
	readonly elementRefptr: EngineElement;
}

/** The bits of `eventReturnResult`. */
const STOP_PROPAGATION = 1;
export const STOP_IMMEDIATE_PROPAGATION = 2;

/** What a read function was made from, for the one that takes its place. */
interface Made {
	readonly id: string;
	readonly captured: object;
	readonly background: readonly BackgroundHandle[];
}

const MADE = Symbol("made from");

function madeFrom(value: unknown): Made | null {
	if (typeof value !== "function" || !(MADE in value)) return null;
	// Boundary: only `ReceivedFunctions` sets it.
	return value[MADE] as Made;
}

/**
 * Gives what the first frame's `drawn` has to the background's `own`, which takes its place: its
 * refs what they hold, and its background functions the calls that wait. Any other `drawn` has none.
 */
export function handOver(drawn: unknown, own: unknown): void {
	if (drawn === own) return;
	if (drawn instanceof SharedRef && own instanceof SharedRef) {
		drawn.handTo(own);
		return;
	}
	const from = madeFrom(drawn);
	if (from !== null) {
		const made = madeFrom(own);
		const to = made?.id === from.id ? made : null;
		for (const [index, handle] of from.background.entries()) {
			handle.handTo(to?.background[index] ?? null);
		}
		handOver(from.captured, to?.captured);
		return;
	}
	if (typeof drawn !== "object" || drawn === null || drawn instanceof SharedRef) return;
	for (const [key, value] of Object.entries(drawn)) {
		handOver(value, isRecord(own) ? own[key] : undefined);
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

/** What one run's main-thread functions share: their refs, and the background's functions. */
export class ReceivedFunctions {
	readonly refs: SharedRefs = new SharedRefs();
	readonly background: BackgroundHandles;

	constructor(deps: BackgroundHandlesDeps) {
		this.background = new BackgroundHandles(deps);
	}

	/** Reads JSON with functions and refs in place of what stands for them. */
	read(json: string): unknown {
		return JSON.parse(json, (_, value: unknown) => {
			if (typeof value !== "object" || value === null) return value;
			if (isRefJson(value)) return this.refs.read(value);
			if (isPlainFunctionJson(value)) return notHere(plainFunctionName(value));
			return isFunctionJson(value) ? this.function(value) : value;
		});
	}

	private function(json: FunctionJson): Runnable {
		const id = functionId(json);
		const body = bodies.get(id);
		if (body === undefined) {
			throw new Error("The main thread doesn't have this function: reload the page.");
		}
		const { captured, background: ids = [] } = json;
		const background = ids.map((each) => {
			return this.background.handle(typeof each === "number" ? each : null);
		});
		const made: Made = { id, captured, background };
		return Object.assign(body(captured, background), { [MADE]: made });
	}
}

/** Stands for a captured function of the background's. */
function notHere(name: string): Runnable {
	return () => {
		throw new Error(
			`${name} isn't on the main thread: import it with { runtime: "shared" }, start its body with "main thread", or give it to runOnBackground.`,
		);
	};
}
