/** Where a task stands: no value yet, under way, or at its maximum. */
export type ProgressStatus = "indeterminate" | "progressing" | "complete";

/** The state of Progress.Root, which its `render` snippet, `class` and `style` receive. */
export interface ProgressRootState {
	/** The current status. */
	status: ProgressStatus;
}

/** Progress.Track's state: the same as the root's. */
export interface ProgressTrackState extends ProgressRootState {}
/** Progress.Indicator's state: the same as the root's. */
export interface ProgressIndicatorState extends ProgressRootState {}
/** Progress.Value's state: the same as the root's. */
export interface ProgressValueState extends ProgressRootState {}
/** Progress.Label's state: the same as the root's. */
export interface ProgressLabelState extends ProgressRootState {}
