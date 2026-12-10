import type { Orientation } from "../../foundation/kernel/index.js";

/** The state of Separator, which its `render` snippet, `class` and `style` receive. */
export interface SeparatorState {
	/** The orientation of the separator. */
	orientation: Orientation;
}
