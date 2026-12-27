import type {
	MenuArrowState,
	MenuBackdropState,
	MenuGroupLabelState,
	MenuGroupState,
	MenuHandle,
	MenuItemState,
	MenuListState,
	MenuPopupState,
	MenuPortalState,
	MenuPositionerState,
	MenuRootChangeEventReason,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
	MenuTriggerState,
	MenuViewportState,
	MenuRootChangeEventDetails as PlatformMenuRootChangeEventDetails,
	MenuRootHighlightEventDetails as PlatformMenuRootHighlightEventDetails,
} from "@sohedra/primitives-core/menu";
import type { LynxElement, LynxElements } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type { LynxTypes, Props, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	MenuArrowState,
	MenuBackdropState,
	MenuGroupLabelState,
	MenuGroupState,
	MenuHandle,
	MenuItemState,
	MenuListState,
	MenuPopupState,
	MenuPortalState,
	MenuPositionerState,
	MenuRootChangeEventReason,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
	MenuTriggerState,
	MenuViewportState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type MenuRootChangeEventDetails = PlatformMenuRootChangeEventDetails<LynxTypes>;

/** The details of `onItemHighlighted`: why the highlight moved, the event, and the item's label. */
export type MenuRootHighlightEventDetails = PlatformMenuRootHighlightEventDetails<LynxTypes>;

/** The props of Menu.Root. */
export interface MenuRootProps<Payload = unknown> {
	/**
	 * Whether the menu is initially open.
	 *
	 * To render a controlled menu, use the `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Whether the menu is currently open (`bind:open`). */
	open?: boolean | undefined;
	/** Event handler called when the menu is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: MenuRootChangeEventDetails) => void) | undefined;
	/** Event handler called after any animations complete when the menu is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item
	 * element (or `undefined` if no item is highlighted) and details containing the reason for the
	 * change, the event, and the item's text label. The `reason` can be:
	 * - `'keyboard'`: the highlight changed due to keyboard navigation.
	 * - `'none'`: the highlight changed for another reason, such as the item list changing, or the
	 *   popup opening or closing.
	 */
	onItemHighlighted?:
		| ((
				highlightedItem: LynxElement | undefined,
				eventDetails: MenuRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/**
	 * Determines if the menu enters a modal state when open.
	 * - `true`: what is below the menu takes no tap.
	 * - `false`: the rest of the app can still be used.
	 * @default true
	 */
	modal?: boolean | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item when the end of the list is reached
	 * while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
	/**
	 * The visual orientation of the menu. Controls whether roving focus uses up/down or left/right
	 * arrow keys.
	 * @default 'vertical'
	 */
	orientation?: MenuRootOrientation | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * ID of the trigger that the menu is associated with.
	 * This is useful in conjunction with the `open` prop to create a controlled menu.
	 */
	triggerId?: string | null | undefined;
	/**
	 * ID of the trigger that the menu is associated with.
	 * This is useful in conjunction with the `defaultOpen` prop to create an initially open menu.
	 */
	defaultTriggerId?: string | null | undefined;
	/**
	 * A handle to associate the menu with a trigger.
	 * If specified, allows external triggers to control the menu's open state.
	 */
	handle?: MenuHandle<Payload> | undefined;
	/** The content of the menu; receives the `payload` of the active trigger. */
	children?: Snippet<[{ payload: Payload | undefined }]> | undefined;
}

/** The imperative actions on `bind:this` of a Menu.Root. */
export interface MenuRootActions {
	/**
	 * Ends the closing phase of the menu after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	unmount: () => void;
	/** Closes the menu. */
	close: () => void;
}

/**
 * Menu.Root as a component type, generic over the payload. The construct signature is the one
 * svelte-check reads to infer `Payload` from the props.
 */
export interface MenuRootComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<MenuRootProps<Payload>>,
	): SvelteComponent<MenuRootProps<Payload>> & {
		$$bindings?: "open";
	} & MenuRootActions;
	<Payload = unknown>(
		internals: unknown,
		props: MenuRootProps<Payload>,
	): ReturnType<Component<MenuRootProps<Payload>, MenuRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Menu.Trigger as a component type, generic over the payload. */
export interface MenuTriggerComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<MenuTriggerProps<Payload>>,
	): SvelteComponent<MenuTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		internals: unknown,
		props: MenuTriggerProps<Payload>,
	): ReturnType<Component<MenuTriggerProps<Payload>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/** The props of Menu.Trigger. */
export interface MenuTriggerProps<Payload = unknown> extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	MenuTriggerState
> {
	/** A handle to associate the trigger with a menu. */
	handle?: MenuHandle<Payload> | undefined;
	/** A payload to pass to the menu when it is opened. */
	payload?: Payload | undefined;
	/**
	 * ID of the trigger. In addition to being forwarded to the rendered element, it is also used
	 * to specify the active trigger for the menu in controlled mode (with the Menu.Root
	 * `triggerId` prop).
	 */
	id?: string | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Menu.Portal. */
export interface MenuPortalProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuPortalState
> {
	/**
	 * Whether to keep the portal mounted mounted while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/**
 * The props of Menu.Positioner. The room for the menu is in `--available-height` and
 * `--available-width`, its trigger's size in `--anchor-width` and `--anchor-height`.
 */
export interface MenuPositionerProps extends AnchoredPositionerProps<MenuPositionerState> {}

/** The props of Menu.Popup. */
export interface MenuPopupProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuPopupState
> {
	/**
	 * Determines the element to focus when the menu is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/** The props of Menu.Arrow. */
export interface MenuArrowProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuArrowState
> {}

/** The props of Menu.Backdrop. */
export interface MenuBackdropProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuBackdropState
> {}

/** The props of Menu.Viewport. */
export interface MenuViewportProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuViewportState
> {}

/** The props every item kind shares. */
interface MenuItemSharedProps {
	/**
	 * The item's name, for a screen reader and for typing to jump to it on a desktop. Without one a
	 * screen reader reads the text inside, and typing doesn't find the item.
	 */
	label?: string | undefined;
}

/** The props of Menu.Item. */
export interface MenuItemProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<PressableAttributes<LynxElements["view"]>, MenuItemState> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether to close the menu when the item is clicked.
	 * @default true
	 */
	closeOnClick?: boolean | undefined;
}

/** The props of Menu.Group. */
export interface MenuGroupProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuGroupState
> {}

/** The props of Menu.GroupLabel. */
export interface MenuGroupLabelProps extends SohedraComponentProps<
	LynxElements["view"],
	MenuGroupLabelState
> {}

/**
 * The props of Menu.List, which scrolls when the items need more room than there is.
 */
export interface MenuListProps extends SohedraComponentProps<
	LynxElements["scroll-view"],
	MenuListState
> {}

/** What a menu item tells its shared wiring. */
export interface MenuItemWiringOptions {
	/** The `label` prop. */
	readonly label: string | undefined;
}

/** What `useMenuItemWiring` returns, for the item's element. */
export interface MenuItemWiring {
	readonly props: Props;
	/** For `Part`'s `after`: the item's button semantics. */
	readonly after: (merged: Props) => Props;
}
