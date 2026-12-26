// The classes of a part's enter and exit transitions, as styling hooks.
import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";

import type { StateAttributesMapping } from "../kernel/index.js";

/** The classes of a part's enter and exit transitions. */
export const TransitionStatusClasses = {
	/** Present when the component begins animating in. */
	startingStyle: "ui-starting-style",
	/** Present when the component is animating out. */
	endingStyle: "ui-ending-style",
} as const;

/** `transitionStatus` → `ui-starting-style` / `ui-ending-style`. */
export const transitionStatusMapping = {
	transitionStatus(value: TransitionStatus): string | null {
		if (value === "starting") return TransitionStatusClasses.startingStyle;
		return value === "ending" ? TransitionStatusClasses.endingStyle : null;
	},
} satisfies StateAttributesMapping<{ transitionStatus: TransitionStatus }>;
