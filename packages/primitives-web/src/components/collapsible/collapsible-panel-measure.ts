// Measuring a collapsible panel on the web: its full size, how it animates, and the alignment
// styles a measurement resets.
import type { PanelDimensions } from "@sohedra/primitives-core/collapsible";
import { warn } from "@sohedra/primitives-core/foundation/kernel";
import { DEV } from "esm-env";

import { ownerWindow, webScheduler } from "../../foundation/kernel/index.js";
import type { PanelAnimationType } from "./collapsible-panel-rules.js";

/** The panel's full size, including what overflows a collapsed box. */
export function getDimensions(element: HTMLElement): PanelDimensions {
	return { height: element.scrollHeight, width: element.scrollWidth };
}

function hasNonZeroDuration(value: string): boolean {
	return value
		.split(",")
		.map((part) => part.trim())
		.some((part) => part !== "" && Number.parseFloat(part) > 0);
}

/**
 * How the panel animates. A keyframe animation that is suppressed right now (`animation-name:
 * none` set to skip the mount animation) still counts, by its duration.
 */
export function getAnimationType(
	element: HTMLElement,
	hasSuppressedMountAnimation: boolean,
): PanelAnimationType {
	const styles = ownerWindow(element).getComputedStyle(element);
	const hasAnimation =
		(styles.animationName
			.split(",")
			.map((name) => name.trim())
			.some((name) => name !== "" && name !== "none") ||
			hasSuppressedMountAnimation) &&
		hasNonZeroDuration(styles.animationDuration);
	const hasTransition = hasNonZeroDuration(styles.transitionDuration);

	if (hasAnimation && hasTransition) {
		if (DEV) {
			warn(
				"CSS transitions and CSS animations both detected on Collapsible or Accordion panel.",
				"Only one of either animation type should be used.",
			);
		}
		return "css-transition";
	}
	if (hasTransition) {
		return "css-transition";
	}
	if (hasAnimation) {
		return "css-animation";
	}
	return "none";
}

/**
 * Writes an inline style override; returns a function removing it again (restoring the previous
 * inline value).
 */
export type StyleOverride = (property: string, value: string, important?: boolean) => () => void;

const LAYOUT_PROPERTIES = ["justify-content", "align-items", "align-content", "justify-items"];

/**
 * Resets the inline alignment styles that distort scroll-size measurements, and puts them back on
 * the next frame. Returns a function that puts them back at once instead.
 */
export function resetLayoutStyles(override: StyleOverride): () => void {
	const restores = LAYOUT_PROPERTIES.map((property) => override(property, "initial", true));
	function restore() {
		for (const restoreProperty of restores) {
			restoreProperty();
		}
	}
	const cancel = webScheduler.frame(restore);
	return () => {
		cancel();
		restore();
	};
}
