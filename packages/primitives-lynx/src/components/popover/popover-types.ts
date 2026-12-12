import type { LynxElements } from "@sohedra/lynx/elements";
import type {
	PopoverArrowState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventDetails as PlatformPopoverRootChangeEventDetails,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTriggerState,
} from "@sohedra/primitives-core/popover";
import type { Snippet } from "svelte";

import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	PopoverArrowState,
	PopoverHandle,
	PopoverPopupState,
	PopoverPortalState,
	PopoverPositionerState,
	PopoverRootChangeEventReason,
	PopoverRootState,
	PopoverTriggerState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type PopoverRootChangeEventDetails = PlatformPopoverRootChangeEventDetails<LynxTypes>;

/** A part on a view: the view's attributes, except those the part sets itself, and its state. */
type ViewProps<State, Own extends string = never> = SohedraComponentProps<
	Omit<LynxElements["view"], Own>,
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
	 * Determines if the popover enters a modal state when open. Lynx has no page scroll lock and no
	 * focus trap yet: the popover's store reads it.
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
 * The props of Popover.Trigger. Lynx has no native button (`nativeButton`); a trigger outside its
 * Root (`handle`) and the hover props (`openOnHover`, `delay`, `closeDelay`) are still to come.
 */
export interface PopoverTriggerProps<Payload = unknown> extends ViewProps<
	PopoverTriggerState,
	"ontap" | "onlayoutchange"
> {
	/** A payload to pass to the popover when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the popover in controlled mode (with the Popover.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/**
 * The props of Popover.Portal. Lynx has one place for a popup's layer, an `<overlay>` at the page's
 * root (`container`). On a phone its view fills the screen; a `style` with a size overrides that.
 */
export interface PopoverPortalProps extends ViewProps<PopoverPortalState, "event-through"> {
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
 * `finalFocus`) is still to come on Lynx.
 */
export interface PopoverPopupProps extends ViewProps<PopoverPopupState> {}

/** The props of Popover.Arrow. */
export interface PopoverArrowProps extends ViewProps<PopoverArrowState, "onlayoutchange"> {}
