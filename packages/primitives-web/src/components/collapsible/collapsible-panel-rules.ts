// The web's decisions for a collapsible panel: what each phase measures, overrides or skips, given
// how the panel animates.
import type { PanelDimensions } from "@sohedra/primitives-core/collapsible";
import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";

/** How a panel animates, read from its computed styles. */
export type PanelAnimationType = "css-transition" | "css-animation" | "none";

/** Where a panel stands when its phase changes. */
export interface PanelPhase {
	readonly open: boolean;
	readonly mounted: boolean;
	/** The root's status. */
	readonly transitionStatus: TransitionStatus;
	/** Whether the keyframe open animation is turned off for this open (initially open). */
	readonly preventOpenAnimation: boolean;
	/** Whether the open that starts skips its motion (a find-in-page reveal). */
	readonly skipsOpenMotion: boolean;
}

/**
 * What the panel does for its current phase: measure it and tell the store, with the style
 * overrides the measurement needs, or tell the store the phase has no motion.
 */
export type PanelStep =
	| { readonly kind: "none" }
	/** An initially open keyframe panel: measure it for its first close. */
	| { readonly kind: "remember-size" }
	/** Opening: measure the open size. */
	| {
			readonly kind: "measure-open";
			/** Reset the alignment styles that distort the measurement until the next frame. */
			readonly resetLayout: boolean;
			/** Turn the keyframes off around the measurement. */
			readonly suppressAnimationName: boolean;
			/** Make this open instant: this duration is `0s` until the next close. */
			readonly zeroDuration: "transition-duration" | "animation-duration" | null;
			/** This open has no motion: it shows `'idle'` at once. */
			readonly skipMotion: boolean;
	  }
	/** A close without motion: it finishes at once. */
	| { readonly kind: "skip-motion" }
	/** A close was requested: measure the size it closes from. */
	| { readonly kind: "measure-close" }
	/** Ending: measure again, and restart the keyframes if it goes on. */
	| { readonly kind: "measure-ending"; readonly restartAnimation: boolean };

/** The phase needs nothing. */
export const NO_STEP: PanelStep = { kind: "none" };

/**
 * What the panel does as it opens, given how it animates and whether this open skips its motion
 * (a find-in-page reveal): measure the open size, with the layout reset for a transition and the
 * keyframes off for an animation.
 */
export function measureOpenStep(animationType: PanelAnimationType, skipMotion: boolean): PanelStep {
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
