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
