/** What `usePressAndHold` reads, from the part's options function. */
export interface PressAndHoldOptions {
	/** Whether the button ignores presses: a running hold stops when it becomes disabled. */
	readonly disabled: boolean;
}
