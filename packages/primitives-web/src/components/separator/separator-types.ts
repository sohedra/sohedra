import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type { SeparatorState } from "@sohedra/primitives-core/separator";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { SeparatorState };

/** The props of Separator. */
export interface SeparatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SeparatorState,
	HTMLDivElement
> {
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
}
