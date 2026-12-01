import type {
	TabsRootOrientation,
	TabsTabActivationDirection,
	TabsTabValue,
} from "./tabs-types.js";

/** Where a tab sits along the list: its left (horizontal) or top (vertical) edge. */
export interface TabPlacement {
	readonly left: number;
	readonly top: number;
}

/**
 * The direction from the previously active tab to the newly active one: from where they sit
 * when both are known, else (a tab added and selected in the same update) from the values
 * themselves when they are numbers or strings of one type.
 */
export function getActivationDirection(
	oldValue: TabsTabValue,
	newValue: TabsTabValue,
	orientation: TabsRootOrientation,
	oldPlacement: TabPlacement | null,
	newPlacement: TabPlacement | null,
): TabsTabActivationDirection {
	if (oldValue == null || newValue == null) {
		return "none";
	}
	const [backward, forward] =
		orientation === "horizontal" ? (["left", "right"] as const) : (["up", "down"] as const);

	if (oldPlacement == null || newPlacement == null) {
		if (
			oldPlacement !== newPlacement &&
			(typeof oldValue === "number" || typeof oldValue === "string") &&
			typeof oldValue === typeof newValue
		) {
			return newValue > oldValue ? forward : backward;
		}
		return "none";
	}

	const edge = orientation === "horizontal" ? "left" : "top";
	if (newPlacement[edge] < oldPlacement[edge]) {
		return backward;
	}
	if (newPlacement[edge] > oldPlacement[edge]) {
		return forward;
	}
	return "none";
}
