import { flushSync, mount as mountComponent, unmount as unmountComponent } from "svelte";
import type { Component } from "svelte";

import type { LynxApp } from "../common/lynx/bts/app.bts.ts";
import type { BackgroundLynx } from "../common/lynx/bts/lynx.bts.ts";
import { decodeToBackground, TO_BACKGROUND_EVENT } from "../common/protocol/to-background.ts";
import { encodeToMainThread, TO_MAIN_THREAD_METHOD } from "../common/protocol/to-main-thread.ts";
import type { ElementNode } from "../elements/element-node.bts.ts";
import { ElementTreeBackground } from "../elements/element-tree.bts.ts";
import { Op, writeOp } from "../elements/ops.ts";
import renderer from "../elements/renderer.bts.ts";
import { HostEvents } from "../events/host-events.bts.ts";
import type { Host } from "../events/host-events.bts.ts";
import { CLOSED, Keyboard } from "../events/keyboard.svelte.ts";
import type { KeyboardState } from "../events/keyboard.svelte.ts";
import { publishEvent } from "../events/publish-event.bts.ts";
import { takeOver } from "../first-frame/handover.bts.ts";
import { SentToMainThread } from "../functions/functions.bts.ts";
import { isMainThreadFunction } from "../functions/main-thread-function.ts";
import type { MainThreadFunction } from "../functions/main-thread-function.ts";
import type { PageProps } from "../mount-page.ts";
import { CurrentPage } from "./current-page.ts";
import { HostValues } from "./host-values.svelte.ts";
import type { GlobalProps, InitData, PageValue } from "./host-values.svelte.ts";
import type { Mount } from "./lifetime.ts";
import { PageLifetime } from "./lifetime.ts";
import { replyMessage } from "./messages.ts";
import type { CallMessage, Patch, ToBackgroundMessage } from "./messages.ts";
import { pageGoneError, WaitingCalls } from "./waiting-calls.ts";

/** What the background's page uses of `lynx`. */
export type PageBackgroundLynx = Pick<
	BackgroundLynx,
	| "__globalProps"
	| "getApp"
	| "getCoreContext"
	| "getJSModule"
	| "getNativeApp"
	| "queueMicrotask"
	| "reportError"
>;

/** What the background's page uses of the background's globals. */
export interface BackgroundGlobals {
	setTimeout(callback: () => void, delay: number): number;
}

/** `updateCardData`'s type when the data replaces the old. */
const RESET_DATA = 1;

/** How long the page matches rows of the first frame before it lets events in: half a frame. */
const MATCHING_TURN_MS = 8;

const current = new CurrentPage<PageBackground>();

/**
 * Listens to Lynx for the page `startPage` starts, and keeps what comes before. `start-up.bts.ts`
 * calls it before the app's code: Lynx drops a message nobody listens for, and an app may start its
 * page later.
 */
export function listenForPage(
	lynx: Pick<PageBackgroundLynx, "getApp" | "getCoreContext" | "getJSModule">,
): void {
	const core = lynx.getCoreContext();
	const app: LynxApp = lynx.getApp();
	current.keepEarly();
	core.addEventListener(TO_BACKGROUND_EVENT, (event) => {
		current.forward((page) => page.onMessage(event));
	});

	app.onAppReload = (data) => {
		current.forward((page) => page.reload(data));
	};
	app.updateCardData = (data, { type }) => {
		current.forward((page) => page.updateData(data, type === RESET_DATA));
	};
	app.updateGlobalProps = (globalProps) => {
		current.forward((page) => page.updateGlobalProps(globalProps));
	};
	app.publishEvent = (handlerName, data) => {
		current.forward((page) => page.publishEvent(handlerName, data));
	};
	app.callDestroyLifetimeFun = () => {
		current.end((page) => page.destroy());
	};

	const emitter = lynx.getJSModule("GlobalEventEmitter");
	emitter.addListener("onWindowResize", (width: number, height: number) => {
		current.forward((page) => page.values.resize(width, height));
	});
	emitter.addListener("onFontScaleChanged", ({ scale }: { readonly scale: number }) => {
		current.forward((page) => {
			page.values.fontScale = scale;
		});
	});
}

/** Starts this view's page on the background. A second start while a page runs is reported. */
export function startPage(
	lynx: PageBackgroundLynx,
	globals: BackgroundGlobals,
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): PageBackground | undefined {
	const started = current.start({
		makePage: () => new PageBackground(lynx, globals, component, props),
		report: (error) => reportTo(lynx, error),
	});

	started?.start();
	current.forwardEarly();

	return started;
}

/**
 * `runOnMainThread(move)(x)` calls the main-thread function `move` there, once the main thread shows
 * all that changed by now. The promise has what it returns, and rejects when it throws or the page
 * is gone.
 */
export function runOnMainThread<Args extends unknown[], Returned>(
	run: (...args: Args) => Returned,
): (...args: Args) => Promise<Awaited<Returned>> {
	if (!isMainThreadFunction(run)) {
		throw new TypeError(
			'runOnMainThread needs a main-thread function: start its body with "main thread".',
		);
	}
	return (...args) => {
		return new Promise((resolve, reject) => {
			if (!current.takesSteps) {
				reject(pageGoneError());
				return;
			}
			current.forward((page) => {
				// Boundary: the function's type says what it answers with, which crosses as JSON.
				const settle = resolve as (value: unknown) => void;
				page.runOnMainThread(run, args).then(settle, reject);
			});
		});
	};
}

/**
 * The native app around the page: `on(host, "onWindowResize", (width, height) => …)` in an effect.
 * Outside of one, where `on` takes every target for a DOM element, call `host.addEventListener`.
 */
export const host: Host = {
	addEventListener: (name, listener) => {
		current.forward((page) => page.hostEvents.add(name, listener));
	},
	removeEventListener: (name, listener) => {
		current.forward((page) => page.hostEvents.remove(name, listener));
	},
};

/** What `mount` takes besides the component. */
export interface MountOptions {
	/** The element the component goes in, last; the page's root without one. */
	readonly target?: ElementNode;
	/**
	 * The contexts it gets, as `getAllContexts` gives them. Without them it has those of the component
	 * whose effect mounts it, and none from an event handler.
	 */
	// Boundary: as in Svelte's own type, a context's key and value can be anything.
	// oxlint-disable-next-line typescript/no-explicit-any
	readonly context?: Map<any, any>;
}

/** The component, and its props with them when it has required ones. */
export type MountArguments<Props extends PageProps, Exports extends PageProps> =
	Partial<Props> extends Props
		? [component: Component<Props, Exports>, options?: MountOptions & { readonly props?: Props }]
		: [component: Component<Props, Exports>, options: MountOptions & { readonly props: Props }];

/**
 * Mounts a component elsewhere in the page, such as a dialog, and returns its exports,
 * which `unmount` takes. Call it in an effect or an event handler. What is still mounted goes with
 * the page when it reloads or ends.
 */
export function mount<Props extends PageProps, Exports extends PageProps>(
	...args: MountArguments<Props, Exports>
): Exports;
export function mount(
	component: Component<PageProps, PageProps>,
	options: MountOptions & { readonly props?: PageProps } = {},
): PageProps {
	const mounted = current.read((page) => page.mount(component, options));
	if (mounted === undefined) throw new Error("mount needs a page: call it after mountPage.");
	return mounted;
}

/** Takes away a component `mount` mounted. */
export function unmount(mounted: PageProps): void {
	current.forward((page) => page.unmount(mounted));
}

/** The on-screen keyboard. What reads `keyboard.current` runs again when the keyboard changes. */
export const keyboard: PageValue<KeyboardState> = pageValue(() => {
	return current.read((page) => page.keyboard.current) ?? CLOSED;
});

/** The data the native app gives the page, with its updates. Read it in a component. */
export const initData: PageValue<InitData> = pageValue(() => {
	return current.read((page) => page.values.initData) ?? {};
});

/** What the native app gives every page, such as a theme. Read it in a component. */
export const globalProps: PageValue<GlobalProps> = pageValue(() => {
	return current.read((page) => page.values.globalProps) ?? {};
});

/** The page's width in `px`, as `100vw`; `undefined` until Lynx tells it, after the first frame. */
export const innerWidth: PageValue<number | undefined> = pageValue(() => {
	return current.read((page) => page.values.innerWidth);
});

/** The page's height in `px`, as `100vh`; `undefined` until Lynx tells it, after the first frame. */
export const innerHeight: PageValue<number | undefined> = pageValue(() => {
	return current.read((page) => page.values.innerHeight);
});

/** How much larger the user has text, 1 being normal; `undefined` until Lynx tells it. */
export const fontScale: PageValue<number | undefined> = pageValue(() => {
	return current.read((page) => page.values.fontScale);
});

function pageValue<Value>(read: () => Value): PageValue<Value> {
	return {
		get current() {
			return read();
		},
	};
}

/** The background's half of a page: from `startPage` until Lynx destroys the view. */
export class PageBackground {
	private readonly lynx: PageBackgroundLynx;
	private readonly globals: BackgroundGlobals;
	private readonly component: Component<Record<string, unknown>>;
	private readonly props: Record<string, unknown>;
	private readonly lifetime: PageLifetime;
	private readonly tree: ElementTreeBackground;
	readonly hostEvents: HostEvents;
	readonly keyboard: Keyboard;
	readonly values: HostValues;
	/** What `mount` mounted and nothing took away. */
	private readonly mountedBeside = new Set<PageProps>();
	/** What changed since the page last sent. */
	private ops: unknown[] = [];
	/** The mount whose first patch went out: later ops go out only for it. */
	private started: Mount | undefined;
	/** The mount that waits for the main thread's first frame, and whether its data changed since. */
	private waiting: { readonly mount: Mount; dataUpdated: boolean } | undefined;
	/** Only the page's first mount has a first frame. */
	private mounted = false;
	private calls = new WaitingCalls();
	private sent = this.newSent();
	/** The mount whose queued ops go out once Svelte's batch that queued them ends. */
	private sendScheduled: Mount | undefined;

	constructor(
		lynx: PageBackgroundLynx,
		globals: BackgroundGlobals,
		component: Component<Record<string, unknown>>,
		props: Record<string, unknown>,
	) {
		this.lynx = lynx;
		this.globals = globals;
		this.component = component;
		this.props = props;
		this.lifetime = new PageLifetime({
			startMount: (mount) => this.startMount(mount),
			report: (error) => this.report(error),
		});
		this.tree = new ElementTreeBackground({
			ops: () => this.nextOps(),
			call: () => this.calls.make(),
			hold: (sent) => this.sent.hold(sent),
			letGo: (sent) => this.sent.letGo(sent),
			warn: (text) => this.warn(text),
			report: (error) => this.report(error),
		});
		this.hostEvents = new HostEvents({
			emitter: () => lynx.getJSModule("GlobalEventEmitter"),
			report: (error) => this.report(error),
		});
		this.keyboard = new Keyboard((heard) => this.hostEvents.add("keyboardstatuschanged", heard));
		this.values = new HostValues(lynx.getApp().params.updateData, lynx.__globalProps);
	}

	get mountNumber(): number {
		return this.lifetime.currentMount.number;
	}

	start(): void {
		this.lifetime.start();
	}

	/** The host reloads the page, with data to add. */
	reload(data: InitData): void {
		this.values.addData(data);
		this.lifetime.reload();
	}

	/** The page's data changed: what read it runs again, and the patch says the data was updated. */
	updateData(data: InitData, isReset: boolean): void {
		if (isReset) {
			this.values.initData = data;
		} else {
			this.values.addData(data);
		}
		const mount = this.lifetime.currentMount;
		if (this.waiting !== undefined) {
			this.waiting.dataUpdated = true;
			this.lifetime.guard(() => flushSync());
			return;
		}
		if (this.started !== mount) return;
		this.lifetime.guard(() => flushSync());
		this.lifetime.guard(() => {
			this.send(mount, { ops: this.takeOps(), dataUpdated: true });
		});
	}

	updateGlobalProps(globalProps: GlobalProps): void {
		// Other libraries read them there.
		this.lynx.__globalProps = globalProps;
		this.values.globalProps = globalProps;
	}

	mount(
		component: Component<PageProps, PageProps>,
		options: MountOptions & { readonly props?: PageProps },
	): PageProps {
		const target = options.target ?? this.tree.root;
		const mounted = mountComponent(component, { ...options, target, renderer });
		this.mountedBeside.add(mounted);
		return mounted;
	}

	unmount(mounted: PageProps): void {
		this.mountedBeside.delete(mounted);
		// Svelte gives what a teardown throws as a rejection.
		unmountComponent(mounted).catch((error: unknown) => this.report(error));
	}

	runOnMainThread(run: MainThreadFunction, args: readonly unknown[]): Promise<unknown> {
		return this.tree.runOnMainThread(run, args);
	}

	publishEvent(handlerName: string, data: unknown): void {
		publishEvent(this.tree, handlerName, data, (error) => this.report(error));
	}

	onMessage(event: { readonly data: unknown }): void {
		this.lifetime.guard(() => {
			const received = decodeToBackground(event);
			if (received.mount !== this.mountNumber) return;
			// Boundary: the main thread's page is the only sender to the background.
			const message = received as typeof received & ToBackgroundMessage;
			switch (message.t) {
				case "reply":
					this.calls.settle(message);
					return;
				case "drawn":
					this.takeOver(message.markup);
					return;
				case "rows":
					this.tree.writeRows(message.ids);
					return;
				case "rowsMade":
					this.tree.matchRows(message.ids);
					return;
				case "call":
					void this.answer(message);
					return;
				case "freed":
					this.sent.freed(message.ids);
					return;
			}
		});
	}

	destroy(): void {
		this.lifetime.end();
		this.hostEvents.end();
	}

	/** Calls the background function a main-thread one gave to `runOnBackground`. */
	private async answer({ call, function: id, args }: CallMessage): Promise<void> {
		const mount = this.lifetime.currentMount;
		const answer = await this.sent.call(id, args);
		if (mount === this.lifetime.currentMount) {
			writeOp(this.nextOps(), Op.Reply, replyMessage(call, answer));
		}
	}

	private newSent(): SentToMainThread {
		return new SentToMainThread({
			freeFunction: (id) => writeOp(this.nextOps(), Op.FreeFunction, id),
			freeRef: (id) => writeOp(this.nextOps(), Op.FreeRef, id),
			observer: (gone) => this.lynx.getNativeApp().createJSObjectDestructionObserver(gone),
		});
	}

	/**
	 * Mounts the root and sends the mount's first patch, which the page's first mount does when the
	 * first frame's message comes. When either throws, the main thread hears `notStarted`.
	 */
	private startMount(mount: Mount): void {
		const waits = !this.mounted;
		this.mounted = true;
		const calls = new WaitingCalls();
		this.calls = calls;
		mount.teardowns.defer(() => calls.abandon());
		this.sent = this.newSent();
		mount.teardowns.defer(() => {
			for (const mounted of this.mountedBeside) {
				this.unmount(mounted);
			}
			this.takeOps();
		});

		if (waits) {
			this.tree.waitForFirstFrame();
			mount.teardowns.defer(() => {
				this.waiting = undefined;
				this.tree.stopWaiting();
			});
		}

		try {
			const { component, props, tree } = this;
			const app = mountComponent(component, { target: tree.root, props, renderer });
			flushSync();
			mount.teardowns.defer(() => {
				this.started = undefined;
				try {
					// Svelte gives what a teardown throws as a rejection.
					unmountComponent(app).catch((error: unknown) => this.report(error));
				} finally {
					// The main thread takes an ended mount's tree off whole, so what unmounting queued would
					// only reach the next mount's tree.
					this.takeOps();
				}
			});
			if (waits) {
				this.waiting = { mount, dataUpdated: false };
			} else {
				this.sendFirst(mount, { ops: this.takeOps() });
			}
		} catch (error) {
			this.failToStart(mount, error);
		}
	}

	/** The first frame is on screen: the waiting mount takes it over, and is started. */
	private takeOver(markup: string): void {
		const { waiting } = this;
		if (waiting === undefined) return;
		this.waiting = undefined;
		const { mount, dataUpdated } = waiting;
		try {
			takeOver(this.tree, markup);
			const ops = this.takeOps();
			if (dataUpdated) {
				this.sendFirst(mount, { ops, dataUpdated });
			} else if (ops.length > 0) {
				this.sendFirst(mount, { ops });
			} else {
				this.started = mount;
			}
			this.matchRowsLater();
		} catch (error) {
			this.failToStart(mount, error);
		}
	}

	/** Matches the first frame's rows nobody has seen yet, in turns with events between them. */
	private matchRowsLater(): void {
		if (!this.tree.hasRowsToMatch) return;
		this.globals.setTimeout(() => {
			this.lifetime.guard(() => {
				const end = Date.now() + MATCHING_TURN_MS;
				while (this.tree.hasRowsToMatch && Date.now() < end) {
					this.tree.matchNextRow();
				}
			});
			this.matchRowsLater();
		}, 0);
	}

	private sendFirst(mount: Mount, patch: Patch): void {
		this.send(mount, patch);
		this.started = mount;
	}

	private failToStart(mount: Mount, error: unknown): void {
		this.report(error);
		this.takeOps();
		this.lifetime.guard(() => this.send(mount, { ops: [], notStarted: true }));
	}

	/** Sends what the started mount queued after Svelte's batch that queued it, in one patch. */
	private scheduleSend(): void {
		const mount = this.started;
		if (mount === undefined || this.sendScheduled === mount) return;
		this.sendScheduled = mount;
		this.lynx.queueMicrotask(() => {
			if (this.started !== mount) return;
			this.sendScheduled = undefined;
			this.lifetime.guard(() => {
				const ops = this.takeOps();
				if (ops.length > 0) {
					this.send(mount, { ops });
				}
			});
		});
	}

	private send(mount: Mount, patch: Patch): void {
		const params = encodeToMainThread(patch, mount.number);
		this.lynx.getNativeApp().callLepusMethod(TO_MAIN_THREAD_METHOD, params);
	}

	/** The ops that go out next. */
	private nextOps(): unknown[] {
		if (this.ops.length === 0) {
			this.scheduleSend();
		}
		return this.ops;
	}

	private takeOps(): unknown[] {
		const { ops } = this;
		this.ops = [];
		return ops;
	}

	private report(error: unknown): void {
		reportTo(this.lynx, error);
	}

	private warn(text: string): void {
		this.lynx.reportError(text, { level: "warning" });
	}
}

function reportTo(lynx: Pick<PageBackgroundLynx, "reportError">, error: unknown): void {
	lynx.reportError(error instanceof Error ? error : String(error));
}
