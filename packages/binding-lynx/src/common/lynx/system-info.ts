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
