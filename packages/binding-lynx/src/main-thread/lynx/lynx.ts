import type {
	CommonLynx,
	CommonPerformance,
	ContextProxy,
	PipelineOptions,
	SystemInfo,
} from "../../shared/lynx/lynx.ts";

/** `lynx` on the main thread; the engine's and native side's proxies are typed by their events. */
export interface MainThreadLynx extends Omit<CommonLynx, "getEngine" | "getNative"> {
	/** Returns the proxy of the engine's context, with its events typed. */
	getEngine(): ContextProxy<EngineEvents>;
	/** Returns the proxy of the native side's context, with its events typed. */
	getNative(): ContextProxy<NativeEvents>;
	/** The main thread's only `SystemInfo`; it has no such global. */
	readonly SystemInfo: SystemInfo;
	/** The host's global props, which Lynx keeps current; missing when the host sets none. */
	readonly __globalProps?: Readonly<Record<string, unknown>>;
	/** The engine's timing, which a framework reports its render stages to. */
	readonly performance: MainThreadPerformance;
}

/** `lynx.performance` on the main thread, as far as a framework reports through it. */
export interface MainThreadPerformance extends CommonPerformance {
	/** Makes a pipeline for a render the main thread starts. */
	_generatePipelineOptions(): PipelineOptions;
	/** Starts the pipeline `pipelineID` now; `pipelineOrigin` names what started it. */
	_onPipelineStart(pipelineID: string): void;
	_onPipelineStart(pipelineID: string, pipelineOrigin: string): void;
}

/**
 * The engine's events on the main thread (`lynx.getEngine()`). Each one's data is the engine call's
 * arguments (`core/renderer/template_assembler.h`, DispatchEventFromEngineToCoreContext).
 */
export interface EngineEvents {
	/** The engine renders the page for the first time. */
	readonly __RenderPage: readonly [
		data: Readonly<Record<string, unknown>> | null,
		options: unknown,
	];
	/** The host sends new page data, or reloads when the options hold `reloadTemplate`. */
	readonly __UpdatePage: readonly [data: unknown, options: unknown];
	/** The host sends new global props. */
	readonly __UpdateGlobalProps: readonly [data: unknown];
	/** A reload is about to take the page's components down. */
	readonly __RemoveComponents: readonly [];
}

/** The native side's events on the main thread (`lynx.getNative()`). */
export interface NativeEvents {
	/** The view is destroyed (`core/shell/lynx_shell.cc`). The data is the instance id. */
	readonly __DestroyLifetime: unknown;
}

/**
 * The global the engine calls for a main-thread function bound to an event or a gesture, when it is
 * set (`core/renderer/events/touch_event_handler.cc`). `worklet` is the value bound with
 * `__AddEvent` or `__SetGestureDetector`.
 */
export type RunWorklet = (
	worklet: unknown,
	params: readonly [event: unknown, gestureManager?: unknown],
	options: { readonly source: RunWorkletSource },
) => WorkletResult | undefined;

/** 1: an event; 2: a gesture. */
export type RunWorkletSource = 1 | 2;

/** What the main-thread function returns to the event. */
export interface WorkletResult {
	/** Bit 1 stops propagation; bit 2 stops immediate propagation. */
	readonly eventReturnResult?: number;
}

/** The global function for the next frame, as a part of the page takes it. */
export interface AnimationFrames {
	/** Calls `callback` before the next frame; returns the request's id. */
	requestAnimationFrame(callback: () => void): number;
}
