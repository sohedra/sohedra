/** The state of Fieldset.Root. */
export interface FieldsetRootState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Fieldset.Legend: the same as the root's. */
export interface FieldsetLegendState extends FieldsetRootState {}
