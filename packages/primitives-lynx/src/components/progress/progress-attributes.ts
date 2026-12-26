// Progress's styling hooks on Lynx: the classes its parts render, and how state maps to
// them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { ProgressRootState } from "./progress-types.js";

/** The classes Progress.Root renders. */
export const ProgressRootClasses = {
	/** Present when the progress has completed. */
	complete: "ui-complete",
	/** Present when the progress is in indeterminate state. */
	indeterminate: "ui-indeterminate",
	/** Present while the progress is progressing. */
	progressing: "ui-progressing",
} as const;

/** The classes Progress.Track renders: the same as the root's. */
export const ProgressTrackClasses = ProgressRootClasses;
/** The classes Progress.Indicator renders: the same as the root's. */
export const ProgressIndicatorClasses = ProgressRootClasses;
/** The classes Progress.Value renders: the same as the root's. */
export const ProgressValueClasses = ProgressRootClasses;
/** The classes Progress.Label renders: the same as the root's. */
export const ProgressLabelClasses = ProgressRootClasses;

/** Progress status → `data-progressing`, `data-complete` or `data-indeterminate`, for every part. */
export const progressStateMapping: StateAttributesMapping<ProgressRootState> = {
	status(value): string {
		return ProgressRootClasses[value];
	},
};
