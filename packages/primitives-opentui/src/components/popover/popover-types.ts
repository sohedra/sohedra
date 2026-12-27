import type {
	PopoverRootChangeEventDetails as PlatformPopoverRootChangeEventDetails,
	PopoverArrowState,
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTitleState,
	PopoverTriggerState,
	PopoverViewportState,
} from "@sohedra/primitives-core/popover";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	PopoverArrowState,
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTitleState,
	PopoverTriggerState,
	PopoverViewportState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type PopoverRootChangeEventDetails = PlatformPopoverRootChangeEventDetails<OpenTUITypes>;

/** A part on a box: the box's options and the part's state. */
type BoxProps<State> = SohedraComponentProps<OpenTUIElements["box"], State>;

/** A part on a box that a click, or Enter or Space, presses. */
type PressableProps<State> = SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	State
>;

/** The props of Popover.Root. */
export interface PopoverRootProps<Payload = unknown> {
	/**
	 * Whether the popover is initially open.
	 *
	 * To render a controlled popover, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the popover is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the popover is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: PopoverRootChangeEventDetails) => void) | undefined;
	/** Event handler called after any animations complete when the popover is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Determines if the popover enters a modal state when open.
	 * - `true`: Tab stays in the popup and what is below it takes no press.
	 * - `false`: the rest of the app can still be used.
	 * - `'trap-focus'`: Tab stays in the popup, and what is below it still takes presses.
	 *
	 * Tab stays in a popup only if it has a Popover.Close, so that there is a way out.
	 * @default false
	 */
	modal?: boolean | "trap-focus" | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled popover.
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the popover is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open popover.
	 */
	defaultTriggerId?: string | null | undefined;
	/**
	 * A handle to associate the popover with a trigger.
	 * If specified, allows external triggers to control the popover's open state.
	 */
	handle?: PopoverHandle<Payload> | undefined;
	/** The content of the popover; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
}

/** The imperative actions on `bind:this` of a Popover.Root. */
export interface PopoverRootActions {
	/** Ends the closing phase of the popover. */
	unmount: () => void;
	/** Closes the popover. */
	close: () => void;
}

/** The props of Popover.Trigger. A terminal has no native button (`nativeButton`). */
export interface PopoverTriggerProps<Payload = unknown> extends Omit<
	PressableProps<PopoverTriggerState>,
	"id"
> {
	/** Associates the trigger with a popover it is outside of. Create it with `Popover.createHandle()`. */
	handle?: PopoverHandle<Payload> | undefined;
	/** A payload to pass to the popover when it is opened. */
	payload?: Payload | undefined;
	/**
	 * Whether the popover should also open when the trigger is hovered.
	 * @default false
	 */
	openOnHover?: boolean | undefined;
	/**
	 * How long to wait before the popover may be opened on hover. Specified in milliseconds.
	 * Requires the `openOnHover` prop.
	 * @default 300
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the popover that was opened on hover. Specified in
	 * milliseconds. Requires the `openOnHover` prop.
	 * @default 0
	 */
	closeDelay?: number | undefined;
	/**
	 * ID of the trigger. It is also used to specify the active trigger for the popover in
	 * controlled mode (with the Popover.Root `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * Popover.Root as a component type, generic over the payload (named here so the package's type
 * declarations can refer to it). The construct signature is the one svelte-check reads to infer
 * `Payload` from the props, so the `children` snippet gets the active trigger's payload type.
 */
export interface PopoverRootComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<PopoverRootProps<Payload>>,
	): SvelteComponent<PopoverRootProps<Payload>> & { $$bindings?: "open" } & PopoverRootActions;
	<Payload = unknown>(
		internals: unknown,
		props: PopoverRootProps<Payload>,
	): ReturnType<Component<PopoverRootProps<Payload>, PopoverRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Popover.Trigger as a component type, generic over the payload. */
export interface PopoverTriggerComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<PopoverTriggerProps<Payload>>,
	): SvelteComponent<PopoverTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		internals: unknown,
		props: PopoverTriggerProps<Payload>,
	): ReturnType<Component<PopoverTriggerProps<Payload>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/**
 * The props of Popover.Portal. A terminal has one place for a popup's layer, the renderer's root
 * (`container`).
 */
export interface PopoverPortalProps extends Omit<BoxProps<PopoverPortalState>, "position"> {
	/**
	 * Whether to keep the portal mounted while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Popover.Positioner. */
export interface PopoverPositionerProps extends AnchoredPositionerProps<PopoverPositionerState> {}

/** The props of Popover.Popup. Its box takes focus when nothing in it does (`focusable`). */
export interface PopoverPopupProps extends Omit<BoxProps<PopoverPopupState>, "focusable"> {
	/**
	 * Determines the element to focus when the popover is opened.
	 * By default, focus moves to the first element Tab stops at in the popup, or to the popup itself.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	initialFocus?: FocusTarget | undefined;
	/**
	 * Determines the element to focus when the popover is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/**
 * The props of Popover.Arrow. It is placed along the popup's edge that faces the anchor, wholly
 * past it: give the Positioner a `sideOffset` of the arrow's size to keep the anchor uncovered.
 */
export interface PopoverArrowProps extends Omit<
	BoxProps<PopoverArrowState>,
	"position" | "left" | "top" | "right" | "bottom"
> {}

/**
 * The props of Popover.Backdrop. It covers the screen, so a press outside the popup lands on it
 * and nothing below it.
 */
export interface PopoverBackdropProps extends Omit<
	BoxProps<PopoverBackdropState>,
	"position" | "left" | "top" | "width" | "height" | "visible"
> {}

/** The props of Popover.Title. Nothing in a terminal reads the popup's label yet. */
export interface PopoverTitleProps extends Omit<BoxProps<PopoverTitleState>, "id"> {
	/** The id of the title's box, which the popover keeps as its title's. */
	id?: string | undefined;
}

/** The props of Popover.Description. Nothing in a terminal reads the popup's description yet. */
export interface PopoverDescriptionProps extends Omit<BoxProps<PopoverDescriptionState>, "id"> {
	/** The id of the description's box, which the popover keeps as its description's. */
	id?: string | undefined;
}

/** The props of Popover.Close. A terminal has no native button (`nativeButton`). */
export interface PopoverCloseProps extends PressableProps<PopoverCloseState> {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * The props of Popover.Viewport. A terminal has no transitions: the previous content is gone at
 * once, and the popup takes its new size without animating.
 */
export interface PopoverViewportProps extends BoxProps<PopoverViewportState> {}
