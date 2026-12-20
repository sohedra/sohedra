import type { ContextProxy } from "../context-proxy.ts";
import type { CommonLynx } from "../lynx.ts";
import type { CommonPerformance, PipelineOptions } from "../performance.ts";
import type { SystemInfo } from "../system-info.ts";
import type { EngineEvents } from "./engine-events.mts.ts";
import type { NativeEvents } from "./native-events.mts.ts";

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
