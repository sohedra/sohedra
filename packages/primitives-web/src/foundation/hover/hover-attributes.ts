// A hover trigger's styling hook on the web: the data attribute of a trigger that hover never
// opens a popup from, which the hover wiring reads too.

/** The data attributes a hover trigger renders. */
export const HoverTriggerDataAttributes = {
	/** Present when the trigger is disabled: hover never opens the popup from it. */
	triggerDisabled: "data-trigger-disabled",
} as const;
