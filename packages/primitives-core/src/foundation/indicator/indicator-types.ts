import type { Scheduler } from "../kernel/index.js";

/** What an indicator reads of its part. */
export interface IndicatorStoreProps {
	/** Whether the indicator shows: its item is selected, its control checked. */
	readonly shown: boolean;
}

/** What an indicator is given once. */
export interface IndicatorStoreDeps {
	/** The platform's scheduler, which times the exit. */
	readonly scheduler: Scheduler;
	/**
	 * Whether a hiding indicator stays mounted until its exit animations finish (a checkbox's), or
	 * unmounts at once (a list item's).
	 * @default false
	 */
	readonly waitsForExit?: boolean | undefined;
}
