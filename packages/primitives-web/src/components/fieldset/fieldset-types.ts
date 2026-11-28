import type { FieldsetLegendState, FieldsetRootState } from "@sohedra/primitives-core/fieldset";
import type { HTMLAttributes, HTMLFieldsetAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { FieldsetLegendState, FieldsetRootState };

/** The props of Fieldset.Root. */
export interface FieldsetRootProps extends SohedraComponentProps<
	HTMLFieldsetAttributes,
	FieldsetRootState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Fieldset.Legend. */
export interface FieldsetLegendProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	FieldsetLegendState,
	HTMLDivElement
> {}
