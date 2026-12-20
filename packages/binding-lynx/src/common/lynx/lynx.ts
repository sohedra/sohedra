import type { ContextProxy, UntypedEvents } from "./context-proxy.ts";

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
