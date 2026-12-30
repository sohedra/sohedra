// The styling hooks the position job writes: a Viewport's classes and how its state maps to them.
import type { AnchoredViewportState } from "@sohedra/primitives-core/foundation/position";

import type { StateAttributesMapping } from "../kernel/index.js";

/** The CSS variables a Positioner sets. */
export const PositionerCssVariables = {
	/** The available width between the trigger and the edge of the viewport. */
	availableWidth: "--available-width",
	/** The available height between the trigger and the edge of the viewport. */
	availableHeight: "--available-height",
	/** The anchor's width. */
	anchorWidth: "--anchor-width",
	/** The anchor's height. */
	anchorHeight: "--anchor-height",
} as const;

/** The classes of a popup's Viewport. */
export const ViewportClasses = {
	/**
	 * The start of the class that says which way the popup's content moved to the active trigger:
	 * `ui-activation-direction-right`.
	 */
	activationDirection: "ui-activation-direction",
	/** Present when the viewport is currently transitioning between old and new content. */
	transitioning: "ui-transitioning",
} as const;

/** `activationDirection` → `ui-activation-direction-…`, without its spaces. */
export const viewportStateMapping = {
	activationDirection(value: string | undefined): string | null {
		return value
			? `${ViewportClasses.activationDirection}-${value.trim().replace(/\s+/g, "-")}`
			: null;
	},
} satisfies StateAttributesMapping<Pick<AnchoredViewportState, "activationDirection">>;
