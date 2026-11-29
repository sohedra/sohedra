import type {
	TooltipArrowState,
	TooltipHandle,
	TooltipInstantType,
	TooltipPopupState,
	TooltipPortalState,
	TooltipPositionerState,
	TooltipProviderState,
	TooltipRootChangeEventDetails as PlatformTooltipRootChangeEventDetails,
	TooltipRootChangeEventReason,
	TooltipRootState,
	TooltipTrackCursorAxis,
	TooltipTriggerState,
	TooltipViewportState,
} from "@sohedra/primitives-core/tooltip";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type {
	Align,
	Boundary,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	PositionerAnchor,
	Side,
} from "../../foundation/position/index.js";

export type {
	TooltipArrowState,
	TooltipHandle,
	TooltipInstantType,
	TooltipPopupState,
	TooltipPortalState,
	TooltipPositionerState,
	TooltipProviderState,
	TooltipRootChangeEventReason,
	TooltipRootState,
	TooltipTrackCursorAxis,
	TooltipTriggerState,
	TooltipViewportState,
};

export type TooltipRootChangeEventDetails = PlatformTooltipRootChangeEventDetails<WebTypes>;

export interface TooltipProviderProps {
	/** The tooltips that share the delay. */
	children?: Snippet | undefined;
	/** How long to wait before opening the tooltip on hover. Specified in milliseconds. */
	delay?: number | undefined;
	/** How long to wait before closing a tooltip. Specified in milliseconds. */
	closeDelay?: number | undefined;
	/**
	 * Another tooltip will open instantly if the previous tooltip is closed within this timeout.
	 * Specified in milliseconds.
	 * @default 400
	 */
	timeout?: number | undefined;
}

export interface TooltipRootProps<Payload = unknown> {
	/**
	 * Whether the tooltip is initially open.
	 *
	 * To render a controlled tooltip, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the tooltip is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the tooltip is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: TooltipRootChangeEventDetails) => void) | undefined;
	/** Event handler called after any animations complete when the tooltip is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Whether the tooltip contents can be hovered without closing the tooltip.
	 * @default false
	 */
	disableHoverablePopup?: boolean | undefined;
	/**
	 * Determines which axis the tooltip should track the cursor on.
	 * @default 'none'
	 */
	trackCursorAxis?: TooltipTrackCursorAxis | undefined;
	/**
	 * Whether the tooltip is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * A handle to associate the tooltip with a trigger. If specified, allows external triggers to
	 * control the tooltip's open state. Can be created with the `Tooltip.createHandle()` method.
	 */
	handle?: TooltipHandle<Payload> | undefined;
	/** The content of the tooltip; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
	/**
	 * ID of the trigger that the tooltip is associated with. This is useful in conjunction with the
	 * `open` prop to create a controlled tooltip. There's no need to specify this prop when the
	 * tooltip is uncontrolled (that is, when the `open` prop is not set).
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the tooltip is associated with. This is useful in conjunction with the
	 * `defaultOpen` prop to create an initially open tooltip.
	 */
	defaultTriggerId?: string | null | undefined;
}

/** The imperative actions on `bind:this` of a Tooltip.Root. */
export interface TooltipRootActions {
	/**
	 * Ends the closing phase of the tooltip after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first, otherwise the tooltip
	 * completes closing on its own.
	 */
	unmount: () => void;
	/** Closes the tooltip. */
	close: () => void;
}

/**
 * Tooltip.Root as a component type, generic over the payload (named here so the package's type
 * declarations can refer to it). The construct signature is the one svelte-check reads to infer
 * `Payload` from the props, so the `children` snippet gets the handle's payload type.
 */
export interface TooltipRootComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<TooltipRootProps<Payload>>,
	): SvelteComponent<TooltipRootProps<Payload>> & { $$bindings?: "open" } & TooltipRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: TooltipRootProps<Payload>,
	): ReturnType<Component<TooltipRootProps<Payload>, TooltipRootActions>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "open";
}

/** Tooltip.Trigger as a component type, generic over the payload. */
export interface TooltipTriggerComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<TooltipTriggerProps<Payload>>,
	): SvelteComponent<TooltipTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: TooltipTriggerProps<Payload>,
	): ReturnType<Component<TooltipTriggerProps<Payload>>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "ref";
}

export interface TooltipTriggerProps<Payload = unknown> extends SohedraComponentProps<
	HTMLButtonAttributes,
	TooltipTriggerState
> {
	/** A handle to associate the trigger with a tooltip. */
	handle?: TooltipHandle<Payload> | undefined;
	/** A payload to pass to the tooltip when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the tooltip in controlled mode (with the Tooltip.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * How long to wait before opening the tooltip on hover. Specified in milliseconds.
	 * @default 600
	 */
	delay?: number | undefined;
	/**
	 * Whether the tooltip should close when this trigger is clicked.
	 * @default true
	 */
	closeOnClick?: boolean | undefined;
	/**
	 * How long to wait before closing the tooltip. Specified in milliseconds.
	 * @default 0
	 */
	closeDelay?: number | undefined;
	/**
	 * If `true`, the tooltip will not open when interacting with this trigger. Note that this
	 * doesn't apply the `disabled` attribute to the trigger element. If you want to disable the
	 * trigger element itself, you can pass the `disabled` prop to the trigger element via the
	 * `render` snippet.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

export interface TooltipPortalProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TooltipPortalState,
	HTMLDivElement
> {
	/**
	 * Whether to keep the portal mounted in the DOM while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?: PortalContainer;
}

export interface TooltipPositionerProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TooltipPositionerState,
	HTMLDivElement
> {
	/**
	 * An element to position the popup against. By default, the popup is positioned against the
	 * trigger.
	 */
	anchor?: PositionerAnchor | undefined;
	/**
	 * Determines which CSS `position` property to use.
	 * @default 'absolute'
	 */
	positionMethod?: "absolute" | "fixed" | undefined;
	/**
	 * Which side of the anchor element to align the popup against. May automatically change to
	 * avoid collisions.
	 * @default 'top'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in pixels. Also accepts a function that returns
	 * the distance to read the dimensions of the anchor and positioner elements, along with its
	 * side and alignment.
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'center'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in pixels. Also accepts a function that returns
	 * the offset to read the dimensions of the anchor and positioner elements, along with its side
	 * and alignment.
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * An element or a rectangle that delimits the area that the popup is confined to.
	 * @default 'clipping-ancestors'
	 */
	collisionBoundary?: Boundary | undefined;
	/**
	 * Additional space to maintain from the edge of the collision boundary.
	 * @default 5
	 */
	collisionPadding?: Padding | undefined;
	/**
	 * Whether to maintain the popup in the viewport after the anchor element was scrolled out of
	 * view.
	 * @default false
	 */
	sticky?: boolean | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup. Use it to
	 * prevent the arrow element from hanging out of the rounded corners of a popup.
	 * @default 5
	 */
	arrowPadding?: number | undefined;
	/**
	 * Whether to disable the popup from tracking any layout shift of its positioning anchor.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/**
	 * Determines how to handle collisions when positioning the popup.
	 * @default { fallbackAxisSide: 'end' }
	 */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

export interface TooltipPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TooltipPopupState,
	HTMLDivElement
> {}

export interface TooltipArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TooltipArrowState,
	HTMLDivElement
> {}

export interface TooltipViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TooltipViewportState,
	HTMLDivElement
> {}
