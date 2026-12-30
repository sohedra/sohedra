import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type { SeparatorState } from "@sohedra/primitives-core/separator";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { SeparatorState };

/** The props of Separator. A screen reader passes it: Lynx has no separator role, and an empty view is silent. */
export interface SeparatorProps extends SohedraComponentProps<
	LynxElements["view"],
	SeparatorState
> {
	/**
	 * The orientation of the separator.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
}
