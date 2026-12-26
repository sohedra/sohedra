import type { MouseEvent } from "@opentui/core";
import type { Emitter } from "@sohedra/primitives-core/foundation/kernel";

/** What the platform tells a press-and-hold, from its options function. */
export interface PressAndHoldOptions {
	/** Whether its button ignores presses. */
	readonly disabled: boolean;
}

/** Tells of each mouse button that goes up in an app. */
export type Releases = Emitter<{ release: MouseEvent }>;
