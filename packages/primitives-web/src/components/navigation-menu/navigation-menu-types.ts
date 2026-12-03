import type {
	NavigationMenuArrowState,
	NavigationMenuBackdropState,
	NavigationMenuContentState,
	NavigationMenuIconState,
	NavigationMenuItemState,
	NavigationMenuLinkState,
	NavigationMenuListState,
	NavigationMenuPopupState,
	NavigationMenuPortalState,
	NavigationMenuPositionerState,
	NavigationMenuRootChangeEventDetails as PlatformNavigationMenuRootChangeEventDetails,
	NavigationMenuRootChangeEventReason,
	NavigationMenuRootState,
	NavigationMenuTriggerState,
	NavigationMenuViewportState,
} from "@sohedra/primitives-core/navigation-menu";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";
import type {
	HTMLAnchorAttributes,
	HTMLAttributes,
	HTMLButtonAttributes,
	HTMLLiAttributes,
} from "svelte/elements";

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
	NavigationMenuArrowState,
	NavigationMenuBackdropState,
	NavigationMenuContentState,
	NavigationMenuIconState,
	NavigationMenuItemState,
	NavigationMenuLinkState,
	NavigationMenuListState,
	NavigationMenuPopupState,
	NavigationMenuPortalState,
	NavigationMenuPositionerState,
	NavigationMenuRootChangeEventReason,
	NavigationMenuRootState,
	NavigationMenuTriggerState,
	NavigationMenuViewportState,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type NavigationMenuRootChangeEventDetails =
	PlatformNavigationMenuRootChangeEventDetails<WebTypes>;

/** The value of the open item, `null` while closed. */
// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
export type NavigationMenuRootValue<TValue = any> = TValue | null;

/** The props of NavigationMenu.Root. */
// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
export interface NavigationMenuRootProps<Value = any> extends SohedraComponentProps<
	HTMLAttributes<HTMLElement>,
	NavigationMenuRootState,
	HTMLElement
> {
	/**
	 * The controlled value of the navigation menu item that should be currently open
	 * (`bind:value`). When non-nullish, the menu will be open. When nullish, the menu will be
	 * closed.
	 *
	 * To render an uncontrolled navigation menu, use the `defaultValue` prop instead.
	 * @default null
	 */
	value?: Value | null | undefined;
	/**
	 * The uncontrolled value of the item that should be initially selected.
	 *
	 * To render a controlled navigation menu, use the `value` prop instead.
	 * @default null
	 */
	defaultValue?: Value | null | undefined;
	/** Callback fired when the value changes. */
	onValueChange?:
		| ((value: Value | null, eventDetails: NavigationMenuRootChangeEventDetails) => void)
		| undefined;
	/** Event handler called after any animations complete when the navigation menu is closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * How long to wait before opening the navigation popup. Specified in milliseconds.
	 * @default 50
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the navigation popup. Specified in milliseconds.
	 * @default 50
	 */
	closeDelay?: number | undefined;
	/**
	 * The orientation of the navigation menu.
	 * @default 'horizontal'
	 */
	orientation?: "horizontal" | "vertical" | undefined;
}

/** The imperative actions on `bind:this` of a NavigationMenu.Root. */
export interface NavigationMenuRootActions {
	/**
	 * Ends the closing phase of the navigation menu popup after an externally controlled closing
	 * animation finishes. Call `preventUnmountOnClose()` in `onValueChange` first, otherwise the
	 * navigation menu popup completes closing on its own. Whether it leaves the DOM is decided by
	 * `keepMounted` on the portal.
	 */
	unmount: () => void;
	/** Closes the navigation menu imperatively when called. */
	close: () => void;
}

/** NavigationMenu.Root as a component type, generic over the item values. */
export interface NavigationMenuRootComponent {
	// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
	new <Value = any>(
		options: ConstructorOptions<NavigationMenuRootProps<Value>>,
	): SvelteComponent<NavigationMenuRootProps<Value>> & {
		$$bindings?: "value" | "ref";
	} & NavigationMenuRootActions;
	// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
	<Value = any>(
		this: void,
		internals: ComponentInternals,
		props: NavigationMenuRootProps<Value>,
	): ReturnType<Component<NavigationMenuRootProps<Value>, NavigationMenuRootActions>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "value" | "ref";
}

/** The props of NavigationMenu.List. */
export interface NavigationMenuListProps extends SohedraComponentProps<
	HTMLAttributes<HTMLUListElement>,
	NavigationMenuListState,
	HTMLUListElement
> {}

/** The props of NavigationMenu.Item. */
export interface NavigationMenuItemProps extends SohedraComponentProps<
	HTMLLiAttributes,
	NavigationMenuItemState,
	HTMLLIElement
> {
	/**
	 * A unique value that identifies this navigation menu item. If no value is provided, a unique
	 * ID will be generated automatically. Use when controlling the navigation menu
	 * programmatically.
	 */
	value?: any; // oxlint-disable-line typescript/no-explicit-any -- the original's public type
}

/** The props of NavigationMenu.Trigger. */
export interface NavigationMenuTriggerProps extends SohedraComponentProps<
	HTMLButtonAttributes,
	NavigationMenuTriggerState,
	HTMLButtonElement
> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of NavigationMenu.Content. */
export interface NavigationMenuContentProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuContentState,
	HTMLDivElement
> {
	/**
	 * Whether to keep the content mounted in the DOM while the popup is closed. Ensures the
	 * content is present during server-side rendering for web crawlers.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of NavigationMenu.Link. */
export interface NavigationMenuLinkProps extends SohedraComponentProps<
	HTMLAnchorAttributes,
	NavigationMenuLinkState,
	HTMLAnchorElement
> {
	/**
	 * Whether the link is the currently active page.
	 * @default false
	 */
	active?: boolean | undefined;
	/**
	 * Whether to close the navigation menu when the link is clicked.
	 * @default false
	 */
	closeOnClick?: boolean | undefined;
}

/** The props of NavigationMenu.Icon. */
export interface NavigationMenuIconProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	NavigationMenuIconState,
	HTMLSpanElement
> {}

/** The props of NavigationMenu.Portal. */
export interface NavigationMenuPortalProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuPortalState,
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

/** The props of NavigationMenu.Positioner. */
export interface NavigationMenuPositionerProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuPositionerState,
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
	 * @default 'bottom'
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
	 * @default { fallbackAxisSide: 'none' } (nested: { fallbackAxisSide: 'end' })
	 */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

/** The props of NavigationMenu.Viewport. */
export interface NavigationMenuViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuViewportState,
	HTMLDivElement
> {}

/** The props of NavigationMenu.Popup. */
export interface NavigationMenuPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLElement>,
	NavigationMenuPopupState,
	HTMLElement
> {}

/** The props of NavigationMenu.Backdrop. */
export interface NavigationMenuBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuBackdropState,
	HTMLDivElement
> {}

/** The props of NavigationMenu.Arrow. */
export interface NavigationMenuArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	NavigationMenuArrowState,
	HTMLDivElement
> {}
