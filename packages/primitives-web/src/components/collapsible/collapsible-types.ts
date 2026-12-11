import type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails as PlatformCollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
} from "@sohedra/primitives-core/collapsible";
import type { TransitionStatus } from "@sohedra/primitives-core/foundation/presence";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type {
	NonNativeButtonProps,
	SohedraComponentProps,
	WebTypes,
	StyleProp,
	Props,
} from "../../foundation/kernel/index.js";

export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type CollapsibleRootChangeEventDetails = PlatformCollapsibleRootChangeEventDetails<WebTypes>;

/** The props of Collapsible.Root. */
export interface CollapsibleRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	CollapsibleRootState,
	HTMLDivElement
> {
	/**
	 * Whether the collapsible panel is currently open (`bind:open`).
	 *
	 * To render an uncontrolled collapsible, use the `defaultOpen` prop instead.
	 */
	open?: boolean | undefined;
	/**
	 * Whether the collapsible panel is initially open.
	 *
	 * To render a controlled collapsible, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Event handler called when the panel is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: CollapsibleRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Collapsible.Trigger. */
export interface CollapsibleTriggerProps
	extends
		NonNativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, CollapsibleTriggerState, HTMLButtonElement> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** The props of Collapsible.Panel. */
export interface CollapsiblePanelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	CollapsiblePanelState,
	HTMLDivElement
> {
	/**
	 * Allows the browser's built-in page search to find and expand the panel contents.
	 *
	 * Overrides the `keepMounted` prop and uses `hidden="until-found"`
	 * to hide the element without removing it from the DOM.
	 *
	 * @default false
	 */
	hiddenUntilFound?: boolean | undefined;
	/**
	 * Whether to keep the element in the DOM while the panel is hidden.
	 * This prop is ignored when `hiddenUntilFound` is used.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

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

/**
 * Writes an inline style override; returns a function removing it again (restoring the previous
 * inline value).
 */
export type StyleOverride = (
	property: string,
	value: string,
	options?: { readonly important?: boolean | undefined },
) => () => void;

/** The names of the CSS variables a panel's size is written to: each component's own. */
export interface CollapsiblePanelSizeVariables {
	readonly height: string;
	readonly width: string;
}

/** What `useCollapsiblePanelMotion` reads of its panel. */
export interface CollapsiblePanelMotionOptions<State> {
	/** The user's `style`, which the panel's own motion overrides follow. */
	readonly style: StyleProp<State>;
}

/** What `useCollapsiblePanelMotion` returns. */
export interface CollapsiblePanelMotion<State> {
	/** For the panel's element: `hidden`, its id, its size variables and the measuring attachment. */
	readonly props: Props;
	/** The style the user's props carry: theirs, then the overrides a motion needs. */
	readonly style: (state: State) => string | undefined;
}

/** What `useCollapsibleToggle` reads of its trigger. */
export interface CollapsibleToggleOptions {
	/** Whether the element is a native `<button>`. */
	readonly native: boolean;
}
