import type { Component } from "svelte";

import { Warnings } from "../../background/elements/warnings.ts";
import type { GlobalEventEmitter, LynxApp } from "../../background/lynx/lynx.ts";
import { listenForPage, startPage } from "../../background/page/current-page.ts";
import type { PageBackground, PageBackgroundLynx } from "../../background/page/page.ts";
import type { FlushOptions, EngineElement } from "../../main-thread/lynx/element-functions.ts";
import type { EngineEvents, NativeEvents } from "../../main-thread/lynx/lynx.ts";
import { startMainThread } from "../../main-thread/page/current-page.ts";
import type {
	MainThreadGlobals,
	PageMainThread,
	PageMainThreadLynx,
} from "../../main-thread/page/page.ts";
import type { ContextProxy } from "../../shared/lynx/lynx.ts";
import {
	decodeToBackground,
	encodeToBackground,
	TO_BACKGROUND_EVENT,
	TO_MAIN_THREAD_METHOD,
} from "../../shared/messages/messages.ts";
import type {
	Received,
	ToBackgroundEvent,
	ToBackgroundMessage,
	ToMainThreadParams,
} from "../../shared/messages/messages.ts";
import type { TestEngine } from "./engine.ts";

/** The app's two copies, and what a test changes of how Lynx joins the threads. */
export interface ThreadsSetup {
	readonly engine: TestEngine;
	readonly App: Component<Record<string, unknown>>;
	readonly props: Record<string, unknown>;
	/** The server copy; without one the main thread draws an empty frame. */
	readonly ServerApp?: Component<Record<string, unknown>>;
	readonly serverProps?: Record<string, unknown>;
	/** Leaves the background's page to `startBackground`, as an app that awaits something first. */
	readonly startsLate?: boolean;
	/** What the host loads the page with. */
	readonly initData?: Record<string, unknown>;
	readonly globalProps?: Record<string, unknown>;
	/** Sends a patch to the main thread through `deliver`; a test may throw instead. */
	send?(params: ToMainThreadParams, deliver: (params: ToMainThreadParams) => void): void;
}

/** Both halves of a page, joined as Lynx joins them, driven through the engine's entry points. */
export interface Threads {
	readonly background: PageBackground;
	readonly mainThread: PageMainThread;
	/** The development warnings the background reported. */
	readonly warnings: string[];
	/** Sends what the background queued now, not after a microtask. */
	sendNow(): void;
	/** The options of every flush, in order. */
	readonly flushes: object[];
	/** The messages the main thread sent the background, which each got at once. */
	readonly toBackground: (Received & ToBackgroundMessage)[];
	/** The errors each thread reported. */
	readonly reported: { background: unknown[]; mainThread: unknown[] };
	/** A global the main thread's page set for the engine to call by name. */
	global(name: string): unknown;
	/** Runs the main thread's frame: the callbacks requested before it. */
	runFrame(): void;
	/** Runs the background's timers, which the page works in when idle; whether there were any. */
	runIdle(): boolean;
	/** Ends what the background has observed, in order, as its engine does with garbage. */
	readonly observers: readonly (() => void)[];
	/** Hands a message to the main thread, as the background's `callLepusMethod` does. */
	deliver(params: ToMainThreadParams): void;
	/** Hands the background a message, as the main thread's run `run` does. */
	tellBackground(message: ToBackgroundMessage, run: number): void;
	/** Keeps the main thread's messages on their way to the background until they are released. */
	holdToBackground(): void;
	releaseToBackground(): void;
	/** Starts the background's page, which `startsLate` left out. */
	startBackground(): void;
	/** Renders the page for the first time, as the engine does. */
	renderPage(): void;
	/**
	 * Lynx posts the reload to the background, then reloads the main thread in the same task
	 * (`TemplateAssembler::ReloadTemplate`): the background reloads before it hears of the new run,
	 * and what it sends comes after the main thread's reload.
	 */
	reload(data?: Record<string, unknown>): void;
	/** The first half of a reload: the main thread has reloaded, the background not yet. */
	reloadMainThread(): void;
	/** The second half of a reload: the background reloads. */
	reloadBackground(data?: Record<string, unknown>): void;
	/** Lynx sends the background an event by its handler's name. */
	publishEvent(handlerName: string, data: unknown): void;
	/** The host gives the page new data: its keys change, or with `resets` it replaces the old. */
	updateData(data?: Record<string, unknown>, resets?: boolean): void;
	/** The host sends new global props; Lynx gives the page all of them. */
	updateGlobalProps(props?: Record<string, unknown>): void;
	/** What another library reads on the background. */
	lynxGlobalProps(): object;
	/** The host sends the page its event `name` with `args`. */
	sendFromHost(name: string, ...args: unknown[]): void;
	/** How many listeners Lynx's emitter has for the host's event `name`. */
	hostListeners(name: string): number;
	/** The view is destroyed. */
	destroy(): void;
}

/** Lynx's emitter, where a listener that throws or leaves disturbs the others (`eventEmitter.ts`). */
class TestEmitter implements Pick<GlobalEventEmitter, "addListener" | "emit" | "removeListener"> {
	readonly listeners: Map<string, ((...args: never[]) => void)[]> = new Map();

	addListener(name: string, listener: (...args: never[]) => void): void {
		this.listeners.set(name, [...(this.listeners.get(name) ?? []), listener]);
	}

	removeListener(name: string, listener: (...args: never[]) => void): void {
		const listeners = this.listeners.get(name) ?? [];
		const index = listeners.indexOf(listener);
		if (index !== -1) {
			listeners.splice(index, 1);
		}
	}

	emit(name: string, args: readonly unknown[]): void {
		for (const listener of this.listeners.get(name) ?? []) {
			// Boundary: a listener knows what its event sends.
			listener(...(args as never[]));
		}
	}
}

type Listener = (event: { readonly data: unknown }) => void;

/** The events the background's core context receives from the main thread: a message, as JSON text. */
export type ToBackgroundEvents = Readonly<Record<typeof TO_BACKGROUND_EVENT, string>>;

/** A context proxy whose events a test sends. */
export class Target<Events> implements Pick<ContextProxy<Events>, "addEventListener"> {
	private readonly listeners = new Map<keyof Events, Listener[]>();

	addEventListener<Type extends keyof Events & string>(
		type: Type,
		listener: (event: { readonly data: Events[Type] }) => void,
	): void {
		const listeners = this.listeners.get(type) ?? [];
		// Boundary: `emit` gives each listener the data of its own event type.
		listeners.push(listener as Listener);
		this.listeners.set(type, listeners);
	}

	emit<Type extends keyof Events & string>(type: Type, data: Events[Type]): void {
		for (const listener of this.listeners.get(type) ?? []) {
			listener({ data });
		}
	}
}

/** A server copy that writes no markup. Boundary: the server calls a component as a plain function. */
const emptyServerApp = (() => {}) as unknown as Component<Record<string, unknown>>;

export function joinThreads(setup: ThreadsSetup): Threads {
	const { engine: elements } = setup;
	const engine = new Target<EngineEvents>();
	const native = new Target<NativeEvents>();
	const core = new Target<ToBackgroundEvents>();
	let frame: (() => void)[] = [];
	let holdsMessages = false;
	const held: string[] = [];
	const flushes: object[] = [];
	const flush = elements.__FlushElementTree.bind(elements);
	const warnings: string[] = [];
	const toBackground: (Received & ToBackgroundMessage)[] = [];
	const observers: (() => void)[] = [];
	const reported = { background: [] as unknown[], mainThread: [] as unknown[] };
	// Boundary: the engine is the main thread's global object, with every function the page calls.
	const globals = Object.assign(elements, {
		__CreatePage: () => elements.page,
		__FlushElementTree(root?: EngineElement, options: FlushOptions = {}) {
			flushes.push(options);
			flush(root, options);
		},
		requestAnimationFrame: (callback: () => void) => frame.push(callback),
	}) as unknown as MainThreadGlobals & Record<string, unknown>;

	let globalProps = setup.globalProps ?? {};
	const mainThread = startMainThread(
		// Boundary: the page uses only these of `lynx`.
		{
			get __globalProps() {
				return globalProps;
			},
			getEngine: () => engine,
			getNative: () => native,
			getJSContext: () => ({
				dispatchEvent(event: ToBackgroundEvent) {
					const message = decodeToBackground(event);
					// Boundary: the main thread's page sends only these.
					toBackground.push(message as typeof message & ToBackgroundMessage);
					if (holdsMessages) {
						held.push(event.data);
					} else {
						core.emit(TO_BACKGROUND_EVENT, event.data);
					}
				},
			}),
			reportError: (error: unknown) => reported.mainThread.push(error),
		} as unknown as PageMainThreadLynx,
		globals,
		setup.ServerApp ?? emptyServerApp,
		setup.serverProps ?? {},
	);

	// Boundary: the main thread's page set this global to its message function.
	const deliver = globals[TO_MAIN_THREAD_METHOD] as (params: ToMainThreadParams) => void;
	const app: LynxApp = { params: { updateData: setup.initData ?? {} } };
	const emitter = new TestEmitter();
	let queued: (() => void)[] = [];
	const sendNow = (): void => {
		const callbacks = queued;
		queued = [];
		for (const callback of callbacks) {
			callback();
		}
	};
	// Boundary: the page uses only these of `lynx`.
	const lynx = {
		__globalProps: globalProps,
		getApp: () => app,
		getCoreContext: () => core,
		getJSModule: () => emitter,
		getNativeApp: () => ({
			callLepusMethod(_name: string, params: ToMainThreadParams) {
				if (setup.send === undefined) {
					deliver(params);
				} else {
					setup.send(params, deliver);
				}
			},
			createJSObjectDestructionObserver: (callback: () => void) => {
				observers.push(callback);
				return {};
			},
		}),
		queueMicrotask(callback: () => void) {
			queued.push(callback);
			queueMicrotask(sendNow);
		},
		reportError(error: unknown, options?: { readonly level?: string }) {
			if (options?.level === "warning") {
				warnings.push(String(error));
			} else {
				reported.background.push(error);
			}
		},
	} as unknown as PageBackgroundLynx;
	let timers: (() => void)[] = [];
	const backgroundGlobals = {
		setTimeout: (callback: () => void): number => timers.push(callback),
	};
	let background: PageBackground | undefined;
	const startBackground = (): void => {
		background = startPage(lynx, backgroundGlobals, setup.App, setup.props, Warnings);
	};
	listenForPage(lynx);
	if (setup.startsLate !== true) {
		startBackground();
	}

	const threads: Threads = {
		// A refused start (a page already runs) leaves these undefined; only that test reads them.
		get background() {
			return background!;
		},
		mainThread: mainThread!,
		warnings,
		sendNow,
		flushes,
		toBackground,
		reported,
		global: (name) => globals[name],
		runFrame() {
			const callbacks = frame;
			frame = [];
			// Last first, as seen on an Android phone: Lynx keeps them in an unordered map.
			for (const callback of callbacks.reverse()) {
				callback();
			}
		},
		runIdle() {
			const callbacks = timers;
			timers = [];
			for (const callback of callbacks) {
				callback();
			}
			return callbacks.length > 0;
		},
		observers,
		deliver,
		tellBackground: (message, run) => {
			core.emit(TO_BACKGROUND_EVENT, encodeToBackground(message, run).data);
		},
		holdToBackground() {
			holdsMessages = true;
		},
		releaseToBackground() {
			holdsMessages = false;
			for (const data of held.splice(0)) {
				core.emit(TO_BACKGROUND_EVENT, data);
			}
		},
		startBackground,
		renderPage() {
			engine.emit("__RenderPage", [setup.initData ?? {}, {}]);
			flush(elements.page, {});
		},
		reload(data) {
			const held = holdsMessages;
			holdsMessages = true;
			threads.reloadMainThread();
			threads.reloadBackground(data);
			holdsMessages = held;
			if (!held) {
				threads.releaseToBackground();
			}
		},
		reloadMainThread: () => engine.emit("__UpdatePage", [{}, { reloadTemplate: true }]),
		reloadBackground: (data = {}) => app.onAppReload?.(data, { processorName: "" }),
		publishEvent: (handlerName, data) => app.publishEvent?.(handlerName, data),
		updateData: (data = {}, resets = false) => {
			app.updateCardData?.(data, { type: resets ? 1 : 0, processorName: "" });
		},
		updateGlobalProps(props = {}) {
			globalProps = { ...globalProps, ...props };
			app.updateGlobalProps?.(globalProps);
			engine.emit("__UpdateGlobalProps", [globalProps]);
		},
		lynxGlobalProps: () => lynx.__globalProps,
		sendFromHost: (name, ...args) => emitter.emit(name, args),
		hostListeners: (name) => emitter.listeners.get(name)?.length ?? 0,
		destroy() {
			// A refused start sets no hooks.
			app.callDestroyLifetimeFun?.();
			native.emit("__DestroyLifetime", 0);
		},
	};
	return threads;
}
