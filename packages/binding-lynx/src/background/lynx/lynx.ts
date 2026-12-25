import type { CommonLynx, CommonPerformance, PipelineOptions } from "../../shared/lynx/lynx.ts";

/** `lynx` on the background (`js_libraries/lynx-core/src/lynx/lynx.ts`). */
export interface BackgroundLynx extends CommonLynx {
	/** The host's global props when the view was loaded: Lynx leaves keeping them current to the page. */
	__globalProps: Readonly<Record<string, unknown>>;
	/** Read-only data the host injects (`LynxBackgroundRuntimeOptions`). */
	readonly __presetData: Record<string, unknown>;
	/** The engine's timing, which a framework reports its render stages to. */
	readonly performance: BackgroundPerformance;
	/** Returns the app object, whose hooks the engine calls by name. */
	getApp(): LynxApp;
	/** Returns the engine's side of the app. */
	getNativeApp(): LynxNativeApp;
	/** Returns the module `registerModule` registered as `name`, or one of Lynx's own. */
	getJSModule(name: "GlobalEventEmitter"): GlobalEventEmitter;
	getJSModule(name: string): unknown;
	/** Registers `module` as `name`, for `getJSModule`. */
	registerModule(name: string, module: object): void;
	/**
	 * Loads and runs the bundle's module at `path`, from `entryName`'s bundle if given, and returns
	 * its exports, cached by path. Throws when it fails. `options.timeout` is in seconds.
	 */
	requireModule(path: string, entryName?: string, options?: { readonly timeout: number }): unknown;
	/** `requireModule` without blocking: `callback` gets the error or the exports. */
	requireModuleAsync(
		path: string,
		callback?: (error: Error | null | undefined, exports?: unknown) => void,
	): void;
	/** Loads the component at `url`; rejects with a `LoadDynamicComponentFailure`. */
	loadDynamicComponent(
		url: string,
		options?: Record<string, unknown>,
	): Promise<LoadDynamicComponentSuccess>;
	/** Sets `dataKey` in the data every view of the group shares, and tells its observers. */
	setSharedData(dataKey: string, dataVal: unknown): void;
	/** Returns `dataKey` of the shared data. */
	getSharedData(dataKey: string): unknown;
	/** Adds `callback`, called with `{ [dataKey]: dataVal }` on each `setSharedData`. */
	registerSharedDataObserver(callback: (data: unknown) => void): void;
	/** Removes `callback` from the shared data's observers. */
	removeSharedDataObserver(callback: (data: unknown) => void): void;
	/** Fetches resources ahead of use; does nothing when the host has no resource module. */
	requestResourcePrefetch(
		data: ResourcePrefetchData,
		callback: (prefetchResult: ResourcePrefetchResult) => void,
		config?: { readonly awaitComplete?: boolean; readonly awaitTimeout?: number },
	): void;
	/** Cancels a prefetch; missing when the host has no resource module. */
	cancelResourcePrefetch?(
		data: ResourcePrefetchData,
		callback: (prefetchResult: ResourcePrefetchResult) => void,
	): void;
	/** Loads a font face; `callback` is required and gets the error, if any. */
	addFont(
		fontFace: { readonly "font-family": string; readonly src: string },
		callback: (error?: Error) => void,
	): void;
	/** Sets how many times a second the page-rect and exposure observers sample (20 by default). */
	setObserverFrameRate(options?: {
		readonly forPageRect?: number;
		readonly forExposureCheck?: number;
	}): void;
	/** Queues `callback` on the engine's microtask queue. */
	queueMicrotask(callback: () => void): void;
	/** Reloads the view with `value` as its page data; `callback` runs when it is done. */
	reload(value?: object, callback?: () => void): void;
	/** Starts the engine's recorder, which records the view for replay. */
	startRecording(value: object): void;
	/** Stops the engine's recorder. */
	stopRecording(value: object): void;
}

/** What `loadDynamicComponent` resolves with. */
export interface LoadDynamicComponentSuccess {
	/** 0: the component loaded. */
	readonly code: 0;
	/** The component's URL and whether it came from the cache. */
	readonly detail?: { readonly schema: string; readonly cache: boolean };
}

/** What `loadDynamicComponent` rejects with. */
export interface LoadDynamicComponentFailure {
	/** 160101 to 160103: a bad response, an empty file, or a decode failure. */
	readonly code: 160101 | 160102 | 160103;
	/** The component's URL and the error's message. */
	readonly detail?: { readonly url: string; readonly errMsg: string };
}

/** The resources `requestResourcePrefetch` fetches. */
export interface ResourcePrefetchData {
	/** Each resource: its URI, its kind and how to fetch it. */
	readonly data: readonly {
		readonly uri: string;
		readonly type: "image" | "video" | "font";
		readonly param?: {
			readonly priority?: "high" | "medium" | "low";
			readonly cacheTarget?: "disk" | "bitmap";
			readonly preloadKey?: string;
			readonly size: number;
		};
	}[];
}

/** What a prefetch reports. */
export interface ResourcePrefetchResult {
	/** 0 on success; 32101 when `data` isn't a list. */
	readonly code: number;
	/** The error's message, when it failed. */
	readonly msg: string;
	/** The result of each resource. */
	readonly details: readonly {
		readonly code: number;
		readonly msg: string;
		readonly uri: string;
		readonly type: "image" | "video";
	}[];
}

/** The background's native modules, by name: each one the host app registers. */
export interface NativeModules {
	/** The module the host registered as `name`. */
	readonly [name: string]: unknown;
}

/** `lynx.performance` on the background, as far as a framework reports through it. */
export interface BackgroundPerformance extends CommonPerformance {
	/** Makes a pipeline for a render the background starts; `undefined` while the view is destroyed. */
	_generatePipelineOptions(): PipelineOptions | undefined;
	/** Starts the pipeline `pipelineID` now, with what Lynx shows about the framework. */
	_onPipelineStart(pipelineID: string, options?: FrameworkPipelineInfo): void;
}

/** What Lynx records about the framework when a pipeline starts. */
export interface FrameworkPipelineInfo {
	/** The framework's name, shown as the timing's `dsl`. */
	readonly dsl?: string;
	/** `hydrate` or `update`, shown as the timing's `stage`. */
	readonly stage?: string;
	/** What started the pipeline. */
	readonly pipelineOrigin?: string;
}

/**
 * The background's app object (`lynx.getApp()`): hooks the engine calls by name when they are set
 * (`core/runtime/js/bindings/js_app.cc`).
 */
export interface LynxApp {
	/** What the view was loaded with: the page's first data, and the address of its bundle. */
	readonly params: {
		readonly updateData?: Readonly<Record<string, unknown>>;
		readonly srcName?: string;
	};
	/** Called on a reload with the new page data and its processor's name. */
	onAppReload?: (
		pageData: Readonly<Record<string, unknown>>,
		options: { readonly processorName: string },
	) => void;
	/**
	 * Called when the host sends page data, with what it sent. `type` is 1 when that replaces the old
	 * data (`core/shell/lynx_card_cache_data_op.h`).
	 */
	updateCardData?: (
		pageData: Readonly<Record<string, unknown>>,
		options: { readonly type: number; readonly processorName: string },
	) => void;
	/** Called when the host sends new global props, with all of them. */
	updateGlobalProps?: (globalProps: Readonly<Record<string, unknown>>) => void;
	/** Called when the view is destroyed (`js_libraries/lynx-core/src/appManager.ts`). */
	callDestroyLifetimeFun?: () => void;
	/** Called for an element's event whose handler, set with `__AddEvent`, is a background name. */
	publishEvent?: (handlerName: string, data: unknown) => void;
}

/** The engine's side of the background app (`lynx.getNativeApp()`). */
export interface LynxNativeApp {
	/** Calls the main thread's global `methodName` with `params`. */
	callLepusMethod(methodName: string, params: unknown, callback?: () => void): void;
	/** Returns an object that calls `callback` once it is garbage; none while the app is destroyed. */
	createJSObjectDestructionObserver(callback: () => void): object | undefined;
}

/**
 * The global event emitter, `lynx.getJSModule("GlobalEventEmitter")`: events the host sends the
 * page, such as the keyboard's (`js_libraries/lynx-core/src/modules/event/eventEmitter.ts`).
 */
export interface GlobalEventEmitter {
	/** Adds `listener` for `eventName`, called with `context` as `this` when one is given. */
	addListener(eventName: string, listener: (...args: never[]) => void, context?: object): void;
	/** Removes the first `listener` added for `eventName`. */
	removeListener(eventName: string, listener: (...args: unknown[]) => void): void;
	/** Removes every listener of `eventName`, or of every event without one. */
	removeAllListeners(eventName?: string): void;
	/** Calls each listener of `eventName` with the items of `args` as its arguments. */
	emit(eventName: string, args: readonly unknown[]): void;
	/** Calls each listener of `eventName` with `args` as its arguments. */
	toggle(eventName: string, ...args: unknown[]): void;
	/** Calls each listener of `eventName` with `params`, parsed first when it is JSON text. */
	trigger(eventName: string, params: string | Record<string, unknown>): void;
}
