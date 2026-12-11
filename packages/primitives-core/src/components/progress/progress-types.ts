import type {
	NumberFormatOptions,
	PlatformTypes,
	Platform,
} from "../../foundation/kernel/index.js";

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

/** The Progress.Root props the store reads. */
export interface ProgressStoreProps {
	/** The current value; `null` while the task's progress is unknown. */
	readonly value: number | null;
	/** The lowest value; `0` when absent. */
	readonly min: number | undefined;
	/** The highest value; `100` when absent. */
	readonly max: number | undefined;
	/** How the value is formatted; absent, it shows as a percentage of the range. */
	readonly format: NumberFormatOptions | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
	/** Gives `aria-valuetext` from the formatted value and the value. */
	readonly getAriaValueText: ((formattedValue: string, value: number | null) => string) | undefined;
}

/** What a progress bar is given once, when it is built. */
export interface ProgressStoreDeps<T extends PlatformTypes> {
	/** The platform, whose locale service formats the value. */
	readonly platform: Pick<Platform<T>, "locale">;
	/** The id a Progress.Label takes unless it is given one: named from the first render on. */
	readonly labelId: string;
}

/** Where a known value sits: its percentage of the range and the value clamped to it. */
export interface Determinate {
	readonly percentageValue: number;
	readonly clampedValue: number;
}
