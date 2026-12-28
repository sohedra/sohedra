import type { KeyEvent } from "@opentui/core";
import type {
	MenuArrowState,
	MenuBackdropState,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuRadioGroupState,
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuSubmenuRootState,
	MenuSubmenuTriggerState,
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
import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type {
	OpenTUITypes,
	Props,
	PropsInput,
	SohedraComponentProps,
} from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	MenuArrowState,
	MenuBackdropState,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuRadioGroupState,
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuSubmenuRootState,
	MenuSubmenuTriggerState,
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
export type MenuRootChangeEventDetails = PlatformMenuRootChangeEventDetails<OpenTUITypes>;

/** The details of `onItemHighlighted`: why the highlight moved, the event, and the item's label. */
export type MenuRootHighlightEventDetails = PlatformMenuRootHighlightEventDetails<OpenTUITypes>;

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
	 * - `'pointer'`: the highlight changed due to the mouse.
	 * - `'none'`: the highlight changed for another reason, such as the item list changing, or the
	 *   popup opening or closing.
	 */
	onItemHighlighted?:
		| ((
				highlightedItem: OpenTUIElement | undefined,
				eventDetails: MenuRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/**
	 * Determines if the menu enters a modal state when open.
	 * - `true`: what is below the menu takes no press.
	 * - `false`: the rest of the app can still be used. A menu opened by hover is never modal.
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
	 * Whether moving the mouse over items highlights them.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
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
	 * When in a submenu, determines whether pressing the Escape key closes the entire menu, or
	 * only the current child menu.
	 * @default false
	 */
	closeParentOnEsc?: boolean | undefined;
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

/** The props of Menu.Trigger. The mouse opens the menu at `onMouseDown`, before `onPress` tells of a whole click. */
export interface MenuTriggerProps<Payload = unknown> extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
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
	/** Whether the menu should also open when the trigger is hovered. */
	openOnHover?: boolean | undefined;
	/**
	 * How long to wait before the menu may be opened on hover. Specified in milliseconds.
	 * Requires the `openOnHover` prop.
	 * @default 100
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the menu that was opened on hover. Specified in
	 * milliseconds. Requires the `openOnHover` prop.
	 * @default 0
	 */
	closeDelay?: number | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Menu.Portal. */
export interface MenuPortalProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuPortalState
> {
	/**
	 * Whether to keep the portal mounted mounted while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/**
 * The props of Menu.Positioner. The menu is never higher than the room for it: give the items a
 * Menu.List, which scrolls.
 */
export interface MenuPositionerProps extends AnchoredPositionerProps<MenuPositionerState> {}

/** The props of Menu.Popup. */
export interface MenuPopupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuPopupState
> {
	/**
	 * Determines the element to focus when the menu is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/** The props of Menu.Arrow. */
export interface MenuArrowProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuArrowState
> {}

/** The props of Menu.Backdrop. */
export interface MenuBackdropProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuBackdropState
> {}

/** The props of Menu.Viewport. */
export interface MenuViewportProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuViewportState
> {}

/** The props every item kind shares. */
interface MenuItemSharedProps {
	/**
	 * The text that typing matches to jump to the item, and that a filter matches. The text it shows when not given.
	 */
	label?: string | undefined;
}

/** The props of Menu.Item. */
export interface MenuItemProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<PressableAttributes<OpenTUIElements["box"]>, MenuItemState> {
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
	OpenTUIElements["box"],
	MenuGroupState
> {}

/** The props of Menu.GroupLabel. */
export interface MenuGroupLabelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuGroupLabelState
> {}

/** Why a checkbox item's checked state changed. */
export type MenuCheckboxItemChangeEventReason = MenuRootChangeEventReason;

/** The details of a checkbox item's change, with `cancel()` to refuse it. */
export type MenuCheckboxItemChangeEventDetails = MenuRootChangeEventDetails;

/** The props of Menu.CheckboxItem. */
export interface MenuCheckboxItemProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<PressableAttributes<OpenTUIElements["box"]>, MenuCheckboxItemState> {
	/**
	 * Whether the checkbox item is currently ticked (`bind:checked`).
	 *
	 * To render an uncontrolled checkbox item, use the `defaultChecked` prop instead.
	 */
	checked?: boolean | undefined;
	/**
	 * Whether the checkbox item is initially ticked.
	 *
	 * To render a controlled checkbox item, use the `checked` prop instead.
	 * @default false
	 */
	defaultChecked?: boolean | undefined;
	/** Event handler called when the checkbox item is ticked or unticked. */
	onCheckedChange?:
		| ((checked: boolean, eventDetails: MenuCheckboxItemChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether to close the menu when the item is clicked.
	 * @default false
	 */
	closeOnClick?: boolean | undefined;
}

/** The props of Menu.CheckboxItemIndicator. */
export interface MenuCheckboxItemIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuCheckboxItemIndicatorState
> {
	/**
	 * Whether to keep the element mounted when the checkbox item is not checked.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** Why a radio group's value changed. */
export type MenuRadioGroupChangeEventReason = MenuRootChangeEventReason;

/** The details of a radio group's change, with `cancel()` to refuse it. */
export type MenuRadioGroupChangeEventDetails = MenuRootChangeEventDetails;

/** The props of Menu.RadioGroup. */
export interface MenuRadioGroupProps<Value = unknown> extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuRadioGroupState
> {
	/**
	 * The controlled value of the radio item that should be currently selected (`bind:value`).
	 *
	 * To render an uncontrolled radio group, use the `defaultValue` prop instead.
	 */
	value?: Value | undefined;
	/**
	 * The uncontrolled value of the radio item that should be initially selected.
	 *
	 * To render a controlled radio group, use the `value` prop instead.
	 */
	defaultValue?: Value | undefined;
	/** Function called when the selected value changes. */
	onValueChange?:
		| ((value: Value, eventDetails: MenuRadioGroupChangeEventDetails) => void)
		| undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** Menu.RadioGroup as a component type, generic over the value. */
export interface MenuRadioGroupComponent {
	new <Value = unknown>(
		options: ComponentConstructorOptions<MenuRadioGroupProps<Value>>,
	): SvelteComponent<MenuRadioGroupProps<Value>> & {
		$$bindings?: "ref" | "value";
	};
	<Value = unknown>(
		internals: unknown,
		props: MenuRadioGroupProps<Value>,
	): ReturnType<Component<MenuRadioGroupProps<Value>>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref" | "value";
}

/** The props of Menu.RadioItem. */
export interface MenuRadioItemProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<PressableAttributes<OpenTUIElements["box"]>, MenuRadioItemState> {
	/** Value of the radio item. This is the value set in the MenuRadioGroup when it is selected. */
	value: unknown;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether to close the menu when the item is clicked.
	 * @default false
	 */
	closeOnClick?: boolean | undefined;
}

/** The props of Menu.RadioItemIndicator. */
export interface MenuRadioItemIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuRadioItemIndicatorState
> {
	/**
	 * Whether to keep the element mounted when the radio item is inactive.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** Why a submenu opened or closed. */
export type MenuSubmenuRootChangeEventReason = MenuRootChangeEventReason;

/** The details of a submenu's open change, with `cancel()` to refuse it. */
export type MenuSubmenuRootChangeEventDetails = MenuRootChangeEventDetails;

/** The props of Menu.SubmenuRoot. */
export interface MenuSubmenuRootProps extends Omit<
	MenuRootProps,
	"modal" | "onOpenChange" | "handle" | "triggerId" | "defaultTriggerId" | "children"
> {
	/** Event handler called when the menu is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: MenuSubmenuRootChangeEventDetails) => void)
		| undefined;
	/** The content of the submenu. */
	children?: Snippet | undefined;
}

/** The props of Menu.SubmenuTrigger. */
export interface MenuSubmenuTriggerProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<PressableAttributes<OpenTUIElements["box"]>, MenuSubmenuTriggerState> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the menu should also open when the trigger is hovered.
	 * @default true
	 */
	openOnHover?: boolean | undefined;
	/**
	 * How long to wait before the menu may be opened on hover. Specified in milliseconds.
	 * @default 100
	 */
	delay?: number | undefined;
	/**
	 * How long to wait before closing the menu that was opened on hover. Specified in
	 * milliseconds.
	 * @default 0
	 */
	closeDelay?: number | undefined;
}

/**
 * The props of Menu.List, which scrolls when the items need more room than there is. Give it a
 * `width`: a scrollbox is as wide as it may be.
 */
export interface MenuListProps extends SohedraComponentProps<
	Omit<OpenTUIElements["scrollbox"], "focusable">,
	MenuListState
> {}

/** What a menu item tells its shared wiring. */
export interface MenuItemWiringOptions {
	/** The `label` prop. */
	readonly label: string | undefined;
	/** Whether the item stays while a query drops it: a submenu trigger, while its submenu is there. */
	readonly isRetained?: boolean | undefined;
}

/** What `useMenuItemWiring` returns, for the item's element. */
export interface MenuItemWiring {
	readonly props: Props;
	/** For `Part`'s `after`: the item's button semantics. */
	readonly after: PropsInput | readonly PropsInput[];
	/** Whether a filterable menu's query keeps the item. */
	readonly isMatched: boolean;
	/** Whether the item renders: it matches, or stays. */
	readonly isVisible: boolean;
}

/** What a key does on a submenu trigger. A filterable menu's input sends it the keys, as it has no focus there. */
export type MenuTriggerKeyHandler = (event: KeyEvent) => void;
