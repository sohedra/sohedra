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
	 * Determines if the popover enters a modal state when open. A terminal has no page scroll to
	 * lock and no focus trap yet: the popover's store reads it.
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

/**
 * The props of Popover.Trigger. A terminal has no native button (`nativeButton`); the hover
 * props (`openOnHover`, `delay`, `closeDelay`) are still to come.
 */
export interface PopoverTriggerProps<Payload = unknown> extends Omit<
	PressableProps<PopoverTriggerState>,
	"id"
> {
	/** Associates the trigger with a popover it is outside of. Create it with `Popover.createHandle()`. */
	handle?: PopoverHandle<Payload> | undefined;
	/** A payload to pass to the popover when it is opened. */
	payload?: Payload | undefined;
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

/**
 * The props of Popover.Popup. Moving focus into the popup and back (`initialFocus`,
 * `finalFocus`) is still to come in a terminal.
 */
export interface PopoverPopupProps extends BoxProps<PopoverPopupState> {}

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
