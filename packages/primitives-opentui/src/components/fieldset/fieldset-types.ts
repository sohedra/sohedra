import type { FieldsetLegendState, FieldsetRootState } from "@sohedra/primitives-core/fieldset";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { FieldsetLegendState, FieldsetRootState };

/** The props of Fieldset.Root. */
export interface FieldsetRootProps extends SohedraComponentProps<
	OpenTUIElements["box"],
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
	OpenTUIElements["box"],
	FieldsetLegendState
> {}
