// ToggleGroup's styling hooks on Lynx: the classes it renders. A name that takes a value is the start of its class:
// `ui-orientation` is `ui-orientation-vertical`.

/** The classes ToggleGroup renders. */
export const ToggleGroupClasses = {
	/** Present when the toggle group is disabled. */
	disabled: "ui-disabled",
	/** Indicates the orientation of the toggle group. */
	orientation: "ui-orientation",
	/**
	 * Present when the toggle group allows multiple buttons to be in the pressed state at the same
	 * time.
	 */
	multiple: "ui-multiple",
} as const;
