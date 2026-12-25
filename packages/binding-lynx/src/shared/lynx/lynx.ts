/**
 * The members of `lynx` on both threads; each thread's `lynx` adds its own. An argument only a
 * second overload takes fails when it is `undefined` rather than left out.
 */
export interface CommonLynx {
	/** Returns the proxy of the engine's context. */
	getEngine(): ContextProxy<UntypedEvents>;
	/** Returns the proxy of the native side's context. */
	getNative(): ContextProxy<UntypedEvents>;
	/** Returns the proxy of the main thread's context. */
	getCoreContext(): ContextProxy<UntypedEvents>;
	/** Returns the proxy of the background's context. */
	getJSContext(): ContextProxy<UntypedEvents>;
	/** Returns the proxy of the UI thread's context. */
	getUIContext(): ContextProxy<UntypedEvents>;
	/** Returns the proxy of the devtool's context. */
	getDevtool(): ContextProxy<UntypedEvents>;
	/** Starts fetching the bundle at `url`, for `loadScript`. */
	fetchBundle(url: string): BundleResponse;
	fetchBundle(url: string, options: object): BundleResponse;
	/**
	 * Runs a custom section of a bundle `fetchBundle` fetched, named by the bundle's URL in
	 * `bundleName`, and returns its `module.exports`.
	 */
	loadScript(sectionName: string, options: { readonly bundleName: string }): unknown;
	/**
	 * What Lynx's chunk loader calls for an `import()` of a lazy bundle, and installs the chunk of; a
	 * framework sets it (`chunk-loading-webpack-plugin`).
	 */
	loadLazyBundle?: (url: string) => Promise<unknown>;
	/** Measures `text` laid out as `textInfo` says. */
	getTextInfo(text: string, textInfo: TextInfo): TextMetrics;
	/** Stops exposure events; `sendEvent` first sends the disappear events of what is exposed. */
	stopExposure(options?: { readonly sendEvent: boolean }): void;
	/** Starts exposure events again. */
	resumeExposure(): void;
	/** Reports `error` to Lynx, as an error by default. */
	reportError(error: string | Error): void;
	reportError(error: string | Error, options: { readonly level?: "error" | "warning" }): void;
	/** The project's `targetSdkVersion` config, when it sets one. */
	readonly targetSdkVersion?: string;
}

/** How `getTextInfo` lays out the text. */
export interface TextInfo {
	/** A CSS length, such as `"14px"`. */
	readonly fontSize: string;
	/** A CSS font family. */
	readonly fontFamily?: string;
	/** A CSS length the text wraps at. */
	readonly maxWidth?: string;
	/** The most lines the text takes. */
	readonly maxLine?: number;
}

/** What `getTextInfo` measured. */
export interface TextMetrics {
	/** The width of the widest line. */
	readonly width: number;
	/** The text of each line, when it wraps at `maxWidth`. */
	readonly content?: readonly string[];
}

/** What `fetchBundle` returns. Its `then` takes one callback and is not a promise's. */
export interface BundleResponse {
	/** Waits for the bundle, at most `timeout` seconds; a timeout has a nonzero `code`. */
	wait(timeout: number): BundleInfo;
	/** Calls `callback` when the bundle resolves. */
	then(callback: (bundleInfo: BundleInfo) => void): void;
}

/** The fetched bundle. */
export interface BundleInfo {
	/** The bundle's URL. */
	readonly url: string;
	/** 0 when it was fetched. */
	readonly code: number;
	/** The error's message, when it failed. */
	readonly error_msg: string;
}

/** A Lynx context proxy (`lynx.getEngine()` and the like), typed by the events it carries. */
export interface ContextProxy<Events> {
	/** Adds `listener` for the events of `type` this context receives. */
	addEventListener<Type extends keyof Events & string>(
		type: Type,
		listener: (event: { readonly data: Events[Type] }) => void,
	): void;
	/** Removes `listener`, the same function `addEventListener` was given. */
	removeEventListener<Type extends keyof Events & string>(
		type: Type,
		listener: (event: { readonly data: Events[Type] }) => void,
	): void;
	/** Sends `event` to the context this proxy stands for, and says whether it was canceled. */
	dispatchEvent(event: { readonly type: string; readonly data: unknown }): DispatchEventResult;
	/** Sends `message` to that context as a `"message"` event. */
	postMessage(message: unknown): void;
}

/** The events of a proxy the binding doesn't listen to: any name, any data. */
export type UntypedEvents = Record<string, unknown>;

/**
 * 0: not canceled; 1: canceled by a handler; 2: canceled by the default handler; 3: canceled before
 * it was dispatched.
 */
export type DispatchEventResult = 0 | 1 | 2 | 3;

/** How a binding hears its event: bubbling, catching, capturing, or from anywhere. */
export type EventBindType =
	| "bindEvent"
	| "catchEvent"
	| "capture-bind"
	| "capture-catch"
	| "global-bindEvent";

/** A pipeline Lynx made for a render: its id, and whether Lynx wants the render's timings. */
export interface PipelineOptions {
	readonly pipelineID: string;
	readonly needTimestamps: boolean;
}

/**
 * The part of `lynx.performance` a framework reports its render timings through; Lynx shows them to
 * apps as `FrameworkPipelineTiming` in its performance entries.
 */
export interface CommonPerformance {
	/** Records that the stage `timingKey`, such as `diffVdomStart`, happened now in `pipelineID`. */
	_markTiming(pipelineID: string, timingKey: string): void;
}

/** The device and engine: a global on the background, `lynx.SystemInfo` on the main thread. */
export interface SystemInfo {
	/** The operating system the view runs on. */
	readonly platform: PlatformType;
	/** The operating system's version; missing on the main thread. */
	readonly osVersion?: string;
	/** The engine's version, such as `"3.2"`. */
	readonly engineVersion: string;
	/** The background's JavaScript engine; missing on the main thread. */
	readonly runtimeType?: "v8" | "jsc" | "quickjs";
	/** The screen's width in physical pixels. */
	readonly pixelWidth: number;
	/** The screen's height in physical pixels. */
	readonly pixelHeight: number;
	/** Physical pixels per logical pixel. */
	readonly pixelRatio: number;
	/**
	 * The theme in the host's config for the view, or an empty object. The background's is always
	 * empty (`core/runtime/js/bindings/global.cc`).
	 */
	readonly theme: object;
}

/**
 * The engine's own builds report a mobile name, `"headless"` or `""`
 * (`core/renderer/tasm/sysinfo/`); desktop builds report `"windows"`, `"macOS"` or `"Linux"`.
 */
export type PlatformType =
	| "Android"
	| "iOS"
	| "Harmony"
	| "windows"
	| "macOS"
	| "Linux"
	| "headless"
	| "";
