import type { ElementFunctions, LynxElement } from "../common/lynx/mts/element-functions.mts.ts";
import type { RunWorklet } from "../common/lynx/mts/run-worklet.mts.ts";
import type { LynxEvent } from "../elements/event-names.ts";
import type { CallMessage, FreedMessage } from "../page/messages.ts";
import type { WaitingCalls } from "../page/waiting-calls.ts";
import { ElementHandle } from "./element.mts.ts";
import type { MainThreadElementDeps } from "./element.mts.ts";
import {
	functionId,
	isFunctionJson,
	isPlainFunctionJson,
	isRefJson,
	MainThreadRef,
	plainFunctionName,
	refId,
} from "./main-thread-function.ts";
import type { FunctionJson, RefJson } from "./main-thread-function.ts";

/**
 * A main-thread function's body: given its captured values and what it gives to `runOnBackground`,
 * it gives the function.
 */
export type Body = (captured: object, background: readonly BackgroundHandle[]) => Runnable;

export type Runnable = (...args: unknown[]) => unknown;

// The app's modules define their functions as they load, before there is a page.
const bodies = new Map<string, Body>();

// The app's modules, and its first frame, make refs. The background's have ids above zero.
let nextDrawnId = -1;

/** The build calls it in the main thread's copy of a module, for each function the module has. */
export function defineMainThreadFunction(id: string, body: Body): void {
	bodies.set(id, body);
}

/** Makes the first frame's ref, which the background's takes the place of. */
export function mainThreadRef(initial: unknown = null): MainThreadRef<unknown> {
	return new MainThreadRef(nextDrawnId--, initial);
}

/** The build puts a function's handle in its place, so `run` is one unless it is given elsewhere. */
export function runOnBackground(run: unknown): (...args: unknown[]) => Promise<unknown> {
	if (!(run instanceof BackgroundHandle)) {
		throw new TypeError(
			"Call runOnBackground in a main-thread function, with the function itself.",
		);
	}
	return (...args) => run.call(args);
}

/** Does nothing: a component that calls it as it is made does so on the background too. */
export function runOnMainThread(): () => Promise<never> {
	return () => new Promise(() => {});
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
	private readonly listeners = new WeakMap<LynxElement, Listeners>();

	constructor(deps: MainThreadFunctionsDeps) {
		this.deps = deps;
	}

	/**
	 * Has `element` run `value` for `event`; `null` takes the function away. Lynx keeps the listener,
	 * so another function for the event binds nothing.
	 */
	listen(element: LynxElement, event: LynxEvent, value: unknown): void {
		if (value !== null && typeof value !== "function") {
			throw new Error(`The value for ${event.name} isn't a main-thread function.`);
		}
		const bound = this.listeners.get(element)?.get(keyOf(event));
		handOver(bound?.run, value);
		if (value !== null) {
			// Boundary: `read` made the function.
			this.listener(element, event).run = value as Runnable;
		} else if (bound !== undefined && bound.around !== null) {
			bound.run = null;
		} else {
			this.listeners.get(element)?.delete(keyOf(event));
			this.bind(element, event, null);
		}
	}

	/** Has `around` hear `element`'s `event` from now, whether or not the app has a function for it. */
	hear(element: LynxElement, event: LynxEvent, around: Around): void {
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
	drop(element: LynxElement): void {
		for (const { run } of this.listeners.get(element)?.values() ?? []) {
			handOver(run, null);
		}
	}

	/** Has `ref`, if any, hold `element` in place of what `held` says the element's ref was. */
	hold(element: LynxElement, held: HeldRef | undefined, ref: unknown): HeldRef | null {
		handOver(held?.ref, ref);
		held?.ref.release(held.element);
		if (!(ref instanceof SharedRef)) return null;
		const own = held?.element ?? new ElementHandle(this.deps, element);
		ref.current = own;
		return { ref, element: own };
	}

	/** What Lynx holds for `element`'s `event`, bound on its first use. */
	private listener(element: LynxElement, event: LynxEvent): Listener {
		const listeners: Listeners = this.listeners.get(element) ?? new Map();
		this.listeners.set(element, listeners);
		const bound = listeners.get(keyOf(event));
		if (bound !== undefined) return bound;
		const listener = new Listener();
		listeners.set(keyOf(event), listener);
		this.bind(element, event, listener);
		return listener;
	}

	/** A `null` value takes away the main thread's listener alone; `null` itself, the background's too. */
	private bind(element: LynxElement, event: LynxEvent, value: Listener | null): void {
		const { bindType, name } = event;
		this.deps.lynx.__AddEvent(element, bindType, name, { type: "worklet", value });
	}

	private elementOf(target: EventTarget | undefined): ElementHandle | undefined {
		return target === undefined ? undefined : new ElementHandle(this.deps, target.elementRefptr);
	}
}

function keyOf({ bindType, name }: LynxEvent): string {
	return `${bindType}:${name}`;
}

/** What an event for the main thread has of its elements (`TouchEventHandler::GetTargetInfo`). */
interface LynxEventData {
	readonly target?: EventTarget;
	readonly currentTarget?: EventTarget;
}

interface EventTarget {
	readonly elementRefptr: LynxElement;
}

/** The bits of `eventReturnResult`. */
const STOP_PROPAGATION = 1;
export const STOP_IMMEDIATE_PROPAGATION = 2;

/** The ref that has an element, as `main-thread:ref` gave it. */
export interface HeldRef {
	readonly ref: SharedRef;
	readonly element: ElementHandle;
}

/** A ref as main-thread functions use it: `current` is the same for all that have the ref. */
class SharedRef {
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

/** A background function as the main-thread function that gives it to `runOnBackground` has it. */
class BackgroundHandle {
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

/** What a read function was made from, for the one that takes its place. */
interface Made {
	readonly id: string;
	readonly captured: object;
	readonly background: readonly BackgroundHandle[];
}

const MADE = Symbol("made from");

function madeFrom(value: unknown): Made | null {
	if (typeof value !== "function" || !(MADE in value)) return null;
	// Boundary: only `MountFunctions` sets it.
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

export interface MountFunctionsDeps {
	/** The mount's calls of the background. */
	readonly calls: Pick<WaitingCalls, "make">;
	send(message: CallMessage | FreedMessage): void;
}

/** How many of a background function's handles are left, and how often the background asked. */
class Handles {
	left = 0;
	asked = 0;
}

/** What one mount's main-thread functions share: their refs, and the background's functions. */
export class MountFunctions {
	private readonly deps: MountFunctionsDeps;
	private readonly refs = new Map<number, SharedRef>();
	private readonly handles = new Map<number, Handles>();
	private readonly registry = new FinalizationRegistry<number>((id) => this.handleGone(id));
	/** The functions to tell the background of, once the running code is done. */
	private freed: number[] = [];

	constructor(deps: MountFunctionsDeps) {
		this.deps = deps;
	}

	/** Reads JSON with functions and refs in place of what stands for them. */
	read(json: string): unknown {
		return JSON.parse(json, (_, value: unknown) => {
			if (typeof value !== "object" || value === null) return value;
			if (isRefJson(value)) return this.ref(value);
			if (isPlainFunctionJson(value)) return notHere(plainFunctionName(value));
			return isFunctionJson(value) ? this.function(value) : value;
		});
	}

	/** Nothing on the background has the ref `id` anymore, so it comes with no other function. */
	freeRef(id: number): void {
		this.refs.delete(id);
	}

	/** The background sends its function `id` no more, and asks to hear when no function has it. */
	freeFunction(id: number): void {
		const handles = this.handles.get(id);
		if (handles === undefined) {
			this.tellFreed(id);
		} else {
			handles.asked++;
		}
	}

	private function(json: FunctionJson): Runnable {
		const id = functionId(json);
		const body = bodies.get(id);
		if (body === undefined) {
			throw new Error("The main thread doesn't have this function: reload the page.");
		}
		const { captured, background: ids = [] } = json;
		const background = ids.map((each) => this.handle(typeof each === "number" ? each : null));
		const made: Made = { id, captured, background };
		return Object.assign(body(captured, background), { [MADE]: made });
	}

	private ref(json: RefJson): SharedRef {
		const id = refId(json);
		const ref = this.refs.get(id) ?? new SharedRef(id, json.initial);
		this.refs.set(id, ref);
		return ref;
	}

	private handle(id: number | null): BackgroundHandle {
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

	private handleGone(id: number): void {
		const handles = this.handles.get(id);
		if (handles === undefined) return;
		handles.left--;
		if (handles.left > 0 || handles.asked === 0) return;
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

/** Stands for a captured function of the background's. */
function notHere(name: string): Runnable {
	return () => {
		throw new Error(
			`${name} isn't on the main thread: import it with { runtime: "shared" }, start its body with "main thread", or give it to runOnBackground.`,
		);
	};
}
