import vm from "node:vm";

import { RuntimeWrapperWebpackPlugin } from "@lynx-js/runtime-wrapper-webpack-plugin";

import type { LynxApp } from "../../src/background/lynx/lynx.ts";
import type { EngineEvents, NativeEvents, RunWorklet } from "../../src/main-thread/lynx/lynx.ts";
import type { ToBackgroundEvent } from "../../src/shared/messages/messages.ts";
import { TestEngine } from "./engine.ts";
import { Target } from "./threads.ts";
import type { ToBackgroundEvents } from "./threads.ts";

/** A page's two scripts as Lynx's encoder got them. */
export interface Scripts {
	readonly mainThread: string;
	readonly background: string;
}

/** A lazy bundle's sections as Lynx's encoder got them. */
export interface LazySections {
	readonly background: { readonly content: string };
	readonly "main-thread": { readonly content: string };
	readonly CSS?: { readonly content: unknown };
}

/** Where a page is, and the lazy bundles it can fetch, each by its address. */
export interface PageSetup {
	readonly address?: string;
	readonly bundles?: LazyBundles;
}

type LazyBundles = Pick<ReadonlyMap<string, LazySections>, "get" | "has">;

/** lynx-core's `lynx`, whose methods work only when called on it. */
interface NativeLynxOwner {
	getNativeLynx(): { queueMicrotask(callback: () => void): void };
}

type Factory = (...args: unknown[]) => void;

/** A background script, as Lynx's wrapper makes it when the engine loads scripts itself. */
interface BackgroundScript {
	init(core: { readonly tt: object }): unknown;
}

/** Takes away what Node has and neither of Lynx's engines does. */
const MISSING_BUILT_INS = `
	delete String.prototype.replaceAll;
	delete String.prototype.at;
	delete Array.prototype.at;
	delete Array.prototype.findLast;
	delete Array.prototype.toSorted;
	delete Object.hasOwn;
	delete Promise.withResolvers;
`;

/**
 * PrimJS's `WeakMap`: it holds a value for as long as the key lives, so one that leads to its own key
 * is never freed (lynx-family/primjs#406). A registry holds what it is given in the same way.
 */
const PRIMJS_WEAK_MAP = `
	globalThis.heldValues = 0;
	globalThis.WeakMap = class extends WeakMap {
		held = new FinalizationRegistry(() => { heldValues--; });
		constructor(entries = []) {
			super();
			for (const [key, value] of entries) this.set(key, value);
		}
		set(key, value) {
			this.delete(key);
			if (value !== key) {
				this.held.register(key, value, key);
				heldValues++;
			}
			return super.set(key, value);
		}
		delete(key) {
			if (this.held.unregister(key)) heldValues--;
			return super.delete(key);
		}
	};
`;

/** lynx-core's own promise: the wrapper puts it in place of the engine's. */
class LynxCorePromise<Value> extends Promise<Value> {}

/** A built page running on the test engine, each script in a context with only its thread's globals. */
export class BundlePage {
	readonly engine: TestEngine = new TestEngine();
	/** The page as the main thread alone drew it. */
	firstFrame = "";
	/** What the scripts reported to Lynx. */
	readonly reported: unknown[] = [];
	/** What the background sent the main thread, as JSON. */
	readonly patches: string[] = [];
	/** Whether the dev client asked Lynx to load the page again. */
	asksForReload = false;
	/** The address of every lazy bundle the background asked for. */
	readonly fetched: string[] = [];
	/** The CSS of each lazy bundle the page applied. */
	readonly adopted: unknown[] = [];
	private readonly app: LynxApp;
	private readonly bundles: LazyBundles;
	/** The style sheets the main thread replaced, as the encoder wrote them. */
	readonly styleSheets: Buffer[] = [];
	private readonly core = new Target<ToBackgroundEvents>();
	private readonly fromBackground = new GlobalEvents();
	private readonly events = new Target<EngineEvents>();
	private readonly mainThread: vm.Context;
	private readonly background: vm.Context;
	/** The main thread's messages before the background's script has run: Lynx holds them too. */
	private held: ToBackgroundEvent[] | undefined = [];
	private readonly devServer = new DevServerSocket();
	/** What the dev server sent, as its JSON texts. */
	readonly devServerMessages: readonly string[] = this.devServer.messages;
	private readonly modules = this.moduleLoader();
	private isClosed = false;

	constructor({ address = "", bundles = new Map<string, LazySections>() }: PageSetup = {}) {
		this.app = { params: { srcName: address } };
		this.bundles = bundles;
		this.mainThread = vm.createContext({
			...this.elementFunctions(),
			__LoadStyleSheet: (key: "CSS", url: string) => this.bundles.get(url)?.[key]?.content ?? null,
			__AdoptStyleSheet: (styles: unknown) => this.adopted.push(styles),
			__CreatePage: () => this.engine.page,
			__FlushElementTree: () => {},
			requestAnimationFrame: (callback: () => void) => setTimeout(callback, 0),
			console,
			lynx: {
				fetchBundle: (url: string) => ({
					wait: () => ({ url, code: this.bundles.has(url) ? 0 : 1, error_msg: "" }),
				}),
				loadScript: (
					section: "main-thread",
					{ bundleName }: { readonly bundleName: string },
				): unknown => {
					return vm.runInContext(this.section(bundleName, section), this.mainThread);
				},
				getEngine: () => this.events,
				getNative: () => new Target<NativeEvents>(),
				getDevtool: () => ({
					replaceStyleSheetByIdWithBase64: (_id: number, content: string) => {
						this.styleSheets.push(Buffer.from(content, "base64"));
					},
				}),
				getJSContext: () => ({
					addEventListener: (type: string, listener: (event: object) => void) => {
						this.fromBackground.addListener(type, listener, {});
					},
					dispatchEvent: (event: ToBackgroundEvent) => {
						if (this.held === undefined) {
							this.core.emit(event.type, event.data);
						} else {
							this.held.push(event);
						}
					},
				}),
				reportError: (error: unknown) => this.reported.push(error),
				SystemInfo: { platform: "Android" },
			},
		});
		this.background = vm.createContext({
			bundleSupportLoadScript: true,
			SystemInfo: { platform: "Android", osVersion: "16" },
			URL,
			URLSearchParams,
		});
		this.engine.runWorklet = (...call) => {
			// Boundary: the main thread's page set this global for Lynx.
			return (this.mainThread["runWorklet"] as RunWorklet)(...call);
		};
		vm.runInContext(MISSING_BUILT_INS + PRIMJS_WEAK_MAP, this.mainThread);
		vm.runInContext(MISSING_BUILT_INS + PRIMJS_WEAK_MAP, this.background);
	}

	/** Runs the scripts as Lynx does: the main thread's renders the page, then the background's. */
	run({ mainThread, background }: Scripts): void {
		vm.runInContext(mainThread, this.mainThread);
		// Boundary: the engine calls this global for the page's data, and fails when there is none.
		(this.mainThread["processData"] as Factory)({}, "");
		this.events.emit("__RenderPage", [{}, {}]);
		this.firstFrame = this.engine.markup();
		this.runBackground(background);
		const held = this.held ?? [];
		this.held = undefined;
		for (const { type, data } of held) {
			this.core.emit(type, data);
		}
	}

	/** The host reloads the page: the main thread first, then the background. */
	reload(): void {
		this.events.emit("__UpdatePage", [{}, { reloadTemplate: true }]);
		this.app.onAppReload?.({}, { processorName: "" });
	}

	/** How many values the background's `WeakMap`s hold, as of the last garbage collection. */
	get heldValues(): number {
		// Boundary: `PRIMJS_WEAK_MAP` sets this global.
		return this.background["heldValues"] as number;
	}

	/** Leaves the dev server: what the page still loads from it gets no answer. */
	close(): void {
		this.isClosed = true;
		this.devServer.close();
	}

	private section(url: string, name: "background" | "main-thread"): string {
		const content = this.bundles.get(url)?.[name].content;
		if (content === undefined) throw new Error(`No lazy bundle ${url}.`);
		return content;
	}

	private runBackground(script: string): unknown {
		// Boundary: the script is wrapped by Lynx's plugin.
		const { init } = vm.runInContext(script, this.background) as BackgroundScript;
		return init({ tt: this.modules });
	}

	/** Loads a script or JSON file of the dev server, as lynx-core does. */
	private async load(url: string): Promise<unknown> {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url}: ${response.status}`);
		const content = await response.text();
		return url.endsWith(".json") ? JSON.parse(content) : this.runBackground(content);
	}

	/** Sends `data` to the handler the first element with the class `name` has for `event`. */
	send(name: string, event: string, data: unknown): void {
		const element = this.engine.find(({ classes }) => classes.split(" ").includes(name));
		const bound = element?.listeners.filter((each) => each.event === event) ?? [];
		const [handlerName] = bound.flatMap((each) => each.handlerName ?? []);
		if (handlerName === undefined) throw new Error(`No .${name} listens to ${event}.`);
		this.app.publishEvent?.(handlerName, data);
	}

	/** Taps the first element with the class `name`: each thread's handlers get the event. */
	tap(name: string): void {
		const element = this.engine.find(({ classes }) => classes.split(" ").includes(name));
		if (element === undefined) throw new Error(`No element has the class ${name}.`);
		for (const { handlerName, data } of this.engine.deliver(element, "tap", {})) {
			this.app.publishEvent?.(handlerName, data);
		}
	}

	/** The engine's element functions, which a script calls as globals. */
	private elementFunctions(): Record<string, unknown> {
		const names = Object.getOwnPropertyNames(TestEngine.prototype).filter((name) => {
			return name.startsWith("__");
		});
		return Object.fromEntries(
			names.map((name) => [
				name,
				(...args: unknown[]): unknown => {
					// Boundary: the names are the engine's methods.
					const method = this.engine[name as keyof TestEngine] as (...args: unknown[]) => unknown;
					return method.apply(this.engine, args);
				},
			]),
		);
	}

	/** lynx-core's modules: a factory gets what Lynx's wrapper names as parameters. */
	private moduleLoader(): object {
		const factories = new Map<string, Factory>();
		const provided: Record<string, unknown> = {
			console,
			setTimeout,
			clearTimeout,
			setInterval,
			clearInterval,
			requestAnimationFrame: (callback: (time: number) => void) => {
				return setTimeout(() => callback(Date.now()), 0);
			},
			cancelAnimationFrame: clearTimeout,
			NativeModules: {
				LynxWebSocketModule: this.devServer,
				LynxDevToolSetModule: {
					invokeCdp: (message: string) => {
						this.asksForReload ||= message.includes("Page.reload");
					},
				},
			},
			lynx: {
				Promise: LynxCorePromise,
				getJSModule: () => this.devServer.events,
				requireModuleAsync: (url: string, done: (error: unknown, loaded?: unknown) => void) => {
					const answer = (error: unknown, loaded?: unknown): void => {
						if (!this.isClosed) {
							done(error, loaded);
						}
					};
					this.load(url).then((loaded) => answer(null, loaded), answer);
				},
				fetch,
				// Lynx Explorer never answers for a bundle the server doesn't have.
				fetchBundle: (url: string) => ({
					// oxlint-disable-next-line unicorn/no-thenable -- Lynx's answer has only a `then`
					then: (answer: (bundle: object) => void) => {
						this.fetched.push(url);
						if (this.bundles.has(url)) {
							setTimeout(() => answer({ url, code: 0, error_msg: "" }), 0);
						}
					},
				}),
				loadScript: (section: "background", { bundleName }: { readonly bundleName: string }) => {
					return this.runBackground(this.section(bundleName, section));
				},
				getNativeLynx: () => ({ queueMicrotask }),
				queueMicrotask(this: NativeLynxOwner, callback: () => void): void {
					this.getNativeLynx().queueMicrotask(callback);
				},
				getApp: () => this.app,
				getCoreContext: () => ({
					addEventListener: this.core.addEventListener.bind(this.core),
					dispatchEvent: (event: { readonly type: string }) => {
						this.fromBackground.emit(event.type, event);
					},
				}),
				getNativeApp: () => ({
					callLepusMethod: (name: string, params: unknown, done?: () => void) => {
						this.patches.push(JSON.stringify(params));
						// Boundary: the main thread's scripts set this global to a function of the params.
						(this.mainThread[name] as Factory)(params);
						if (done !== undefined) {
							setTimeout(done, 0);
						}
					},
					createJSObjectDestructionObserver: () => ({}),
				}),
				reportError: (error: unknown) => this.reported.push(error),
			},
		};
		// Boundary: the plugin's default is the list itself.
		const parameters = RuntimeWrapperWebpackPlugin.defaultOptions.injectVars as string[];
		return {
			define: (id: string, factory: Factory) => factories.set(id, factory),
			require: (id: string) => {
				const module = { exports: {} };
				const values = parameters.map((name) => provided[name]);
				factories.get(id)?.(undefined, module, module.exports, ...values);
				return module.exports;
			},
		};
	}
}

/** lynx-core's `GlobalEventEmitter`, as far as Lynx's socket uses it: a listener comes with its `this`. */
class GlobalEvents {
	private readonly listeners = new Map<string, Set<(event: object) => void>>();

	addListener(name: string, listener: (event: object) => void, context: object): void {
		const listeners = this.listeners.get(name) ?? new Set();
		listeners.add((event) => listener.call(context, event));
		this.listeners.set(name, listeners);
	}

	emit(name: string, event: object): void {
		for (const listener of this.listeners.get(name) ?? []) {
			listener(event);
		}
	}
}

/** Lynx's native socket module, on Node's `WebSocket`. It tells the page what happens as events. */
class DevServerSocket {
	readonly events = new GlobalEvents();
	readonly messages: string[] = [];
	private socket: WebSocket | undefined;

	connect(url: string, _protocols: string[], _options: object, id: number): void {
		this.socket = new WebSocket(url);
		this.socket.addEventListener("open", () => this.events.emit("websocketOpen", { id }));
		this.socket.addEventListener("message", (event) => {
			const data = String(event.data);
			this.messages.push(data);
			this.events.emit("websocketMessage", { id, type: "text", data });
		});
	}

	send(data: string): void {
		this.socket?.send(data);
	}

	close(): void {
		this.socket?.close();
	}
}
