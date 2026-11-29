// Progress's styling hooks on the web: the data attributes its parts render, and how state maps to
// them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { ProgressRootState } from "./progress-types.js";

/** The data attributes Progress.Root renders. */
export const ProgressRootDataAttributes = {
	/** Present when the progress has completed. */
	complete: "data-complete",
	/** Present when the progress is in indeterminate state. */
	indeterminate: "data-indeterminate",
	/** Present while the progress is progressing. */
	progressing: "data-progressing",
} as const;

/** The data attributes Progress.Track renders: the same as the root's. */
export const ProgressTrackDataAttributes = ProgressRootDataAttributes;
/** The data attributes Progress.Indicator renders: the same as the root's. */
export const ProgressIndicatorDataAttributes = ProgressRootDataAttributes;
/** The data attributes Progress.Value renders: the same as the root's. */
export const ProgressValueDataAttributes = ProgressRootDataAttributes;
/** The data attributes Progress.Label renders: the same as the root's. */
export const ProgressLabelDataAttributes = ProgressRootDataAttributes;

/** Progress status → `data-progressing`, `data-complete` or `data-indeterminate`, for every part. */
export const progressStateMapping: StateAttributesMapping<ProgressRootState> = {
	status(value): Record<string, string> {
		return { [ProgressRootDataAttributes[value]]: "" };
	},
};
