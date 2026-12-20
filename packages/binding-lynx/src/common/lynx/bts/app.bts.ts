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
