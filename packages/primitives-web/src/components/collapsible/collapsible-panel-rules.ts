// The web's decisions for a collapsible panel: what each phase measures, overrides or skips, given
// how the panel animates.
import type { PanelDimensions } from "@sohedra/primitives-core/collapsible";

import type { PanelAnimationType, PanelPhase, PanelStep } from "./collapsible-types.js";

/** The phase needs nothing. */
export const NO_STEP: PanelStep = { kind: "none" };

/**
 * What the panel does as it opens, given how it animates and whether this open skips its motion
 * (a find-in-page reveal): measure the open size, with the layout reset for a transition and the
 * keyframes off for an animation.
 */
function measureOpenStep(animationType: PanelAnimationType, skipMotion: boolean): PanelStep {
	if (animationType === "none") {
		return {
			kind: "measure-open",
			resetLayout: false,
			suppressAnimationName: false,
			zeroDuration: null,
			skipMotion: true,
		};
	}
	if (animationType === "css-transition") {
		return {
			kind: "measure-open",
			resetLayout: true,
			suppressAnimationName: false,
			zeroDuration: skipMotion ? "transition-duration" : null,
			skipMotion,
		};
	}
	return {
		kind: "measure-open",
		resetLayout: false,
		suppressAnimationName: true,
		zeroDuration: skipMotion ? "animation-duration" : null,
		skipMotion,
	};
}

/**
 * The panel's phase changed (or how it animates did): what it does now. An initially open keyframe
 * panel keeps its size for its first close; an open measures; a close measures as it is requested
 * and again as it ends, or finishes at once without motion.
 */
export function panelStep(phase: PanelPhase, animationType: PanelAnimationType): PanelStep {
	const { open, mounted, transitionStatus } = phase;
	if (
		open &&
		transitionStatus === "idle" &&
		phase.preventOpenAnimation &&
		animationType === "css-animation"
	) {
		return { kind: "remember-size" };
	}
	if (open && transitionStatus === "starting") {
		return measureOpenStep(animationType, phase.skipsOpenMotion);
	}
	// Closing was requested: keep the size it closes from, before the ending styles apply.
	if (!open && mounted && (transitionStatus === "idle" || transitionStatus === "starting")) {
		return animationType === "none" ? { kind: "skip-motion" } : { kind: "measure-close" };
	}
	if (transitionStatus !== "ending") {
		return NO_STEP;
	}
	// Already ending when first seen: without motion there is nothing to wait for.
	if (animationType === "none") {
		return { kind: "skip-motion" };
	}
	return { kind: "measure-ending", restartAnimation: animationType === "css-animation" };
}

/**
 * The size the size variables show. A keyframe close starts in the update that requests it, before
 * the panel is measured again, so while nothing is published it runs from the last size measured.
 */
export function renderedSize(
	closing: boolean,
	animationType: PanelAnimationType | null,
	published: PanelDimensions,
	lastSize: PanelDimensions,
): PanelDimensions {
	return closing &&
		animationType === "css-animation" &&
		published.height === undefined &&
		published.width === undefined
		? lastSize
		: published;
}

/** Whether a closed `hiddenUntilFound` panel keeps its collapsed transition styles. */
export function persistsHiddenTransitionStyles(
	hiddenUntilFound: boolean,
	hidden: boolean,
	animationType: PanelAnimationType | null,
): boolean {
	return hiddenUntilFound && hidden && animationType !== "css-animation";
}
