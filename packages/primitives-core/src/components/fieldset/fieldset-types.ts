import type { FieldsetView } from "../../foundation/form/index.js";

/** The state of Fieldset.Root. */
export interface FieldsetRootState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Fieldset.Legend: the same as the root's. */
export interface FieldsetLegendState extends FieldsetRootState {}

/** The Fieldset.Root props the store reads. */
export interface FieldsetStoreProps {
	/** Whether the fieldset's controls ignore user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a fieldset is given once, when it is built. */
export interface FieldsetStoreDeps {
	/** The enclosing fieldset: `NULL_FIELDSET` outside one. */
	readonly parent: FieldsetView;
	/** The id its legend takes, which the fieldset names from the server render on. */
	readonly legendId: string;
}
