// ToggleGroup's styling hooks on the web: the data attributes it renders.

/** The data attributes ToggleGroup renders. */
export const ToggleGroupDataAttributes = {
	/** Present when the toggle group is disabled. */
	disabled: "data-disabled",
	/** Indicates the orientation of the toggle group. */
	orientation: "data-orientation",
	/**
	 * Present when the toggle group allows multiple buttons to be in the pressed state at the same
	 * time.
	 */
	multiple: "data-multiple",
} as const;
