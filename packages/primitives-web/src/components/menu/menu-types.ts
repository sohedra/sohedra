import type { PopupPortalStore } from "@sohedra/primitives-core/foundation/popup";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import type {
	MenuArrowState,
	MenuBackdropState,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuClearState,
	MenuEmptyState,
	MenuFilterProviderChangeEventReason,
	MenuFilterProviderState,
	MenuGroupLabelState,
	MenuGroupState,
	MenuHandle,
	MenuInputState,
	MenuInstantType,
	MenuItemState,
	MenuLinkItemState,
	MenuListState,
	MenuPopupState,
	MenuPortalState,
	MenuPositionerState,
	MenuRadioGroupState,
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuRootChangeEventDetails as PlatformMenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootHighlightEventDetails as PlatformMenuRootHighlightEventDetails,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
	MenuSubmenuRootState,
	MenuSubmenuTriggerState,
	MenuTriggerState,
	MenuViewportState,
	MenuRootView,
	MenuFilterMode,
} from "@sohedra/primitives-core/menu";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAnchorAttributes, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type { FocusTarget } from "../../foundation/focus/index.js";
import type {
	ConstructorOptions,
	NativeButtonProps,
	NonNativeButtonProps,
	SohedraComponentProps,
	WebTypes,
	Props,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	MenuArrowState,
	MenuBackdropState,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemState,
	MenuClearState,
	MenuEmptyState,
	MenuFilterProviderChangeEventReason,
	MenuFilterProviderState,
	MenuGroupLabelState,
	MenuGroupState,
	MenuHandle,
	MenuInputState,
	MenuInstantType,
	MenuItemState,
	MenuLinkItemState,
	MenuListState,
	MenuPopupState,
	MenuPortalState,
	MenuPositionerState,
	MenuRadioGroupState,
	MenuRadioItemIndicatorState,
	MenuRadioItemState,
	MenuRootChangeEventReason,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootState,
	MenuSubmenuRootState,
	MenuSubmenuTriggerState,
	MenuTriggerState,
	MenuViewportState,
};

/** The details of an open change: why and how it happened, and `cancel()` to refuse it. */
export type MenuRootChangeEventDetails = PlatformMenuRootChangeEventDetails<WebTypes>;

/** The details of `onItemHighlighted`: why the highlight moved, the event, and the item's label. */
export type MenuRootHighlightEventDetails = PlatformMenuRootHighlightEventDetails<WebTypes>;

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
	 * - `'pointer'`: the highlight changed due to pointer hovering.
	 * - `'none'`: the highlight changed for another reason, such as the item list changing, or the
	 *   popup opening or closing.
	 */
	onItemHighlighted?:
		| ((
				highlightedItem: HTMLElement | undefined,
				eventDetails: MenuRootHighlightEventDetails,
		  ) => void)
		| undefined;
	/**
	 * Determines if the menu enters a modal state when open.
	 * - `true`: user interaction is limited to the menu: document page scroll is locked and pointer
	 *   interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 *
	 * Nested menus ignore this prop, and menus opened by hover are never modal.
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
	 * Whether moving the pointer over items should highlight them. Disabling this prop allows CSS
	 * `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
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
		options: ConstructorOptions<MenuRootProps<Payload>>,
	): SvelteComponent<MenuRootProps<Payload>> & {
		$$bindings?: "open";
	} & MenuRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: MenuRootProps<Payload>,
	): ReturnType<Component<MenuRootProps<Payload>, MenuRootActions>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open";
}

/** Menu.Trigger as a component type, generic over the payload. */
export interface MenuTriggerComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<MenuTriggerProps<Payload>>,
	): SvelteComponent<MenuTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: MenuTriggerProps<Payload>,
	): ReturnType<Component<MenuTriggerProps<Payload>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref";
}

/** The props of Menu.Trigger. */
export interface MenuTriggerProps<Payload = unknown>
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, MenuTriggerState, HTMLElement> {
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
	HTMLAttributes<HTMLDivElement>,
	MenuPortalState,
	HTMLDivElement
> {
	/**
	 * Whether to keep the portal mounted in the DOM while the popup is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/** A parent element to render the portal element into. */
	container?: PortalContainer | undefined;
}

/**
 * The props of Menu.Positioner. A submenu defaults `side` to `'inline-end'` and `align` to
 * `'start'`.
 */
export interface MenuPositionerProps extends AnchoredPositionerProps<MenuPositionerState> {}

/** The props of Menu.Popup. */
export interface MenuPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuPopupState,
	HTMLDivElement
> {
	/**
	 * Determines the element to focus when the menu is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: FocusTarget | undefined;
}

/** The props of Menu.Arrow. */
export interface MenuArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuArrowState,
	HTMLDivElement
> {}

/** The props of Menu.Backdrop. */
export interface MenuBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuBackdropState,
	HTMLDivElement
> {}

/** The props of Menu.Viewport. */
export interface MenuViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuViewportState,
	HTMLDivElement
> {}

/** The props every item kind shares. */
interface MenuItemSharedProps {
	/**
	 * Overrides the text label to use when the item is matched during keyboard text navigation
	 * and filtering. Falls back to the rendered text when not provided.
	 */
	label?: string | undefined;
}

/** The props of Menu.Item. */
export interface MenuItemProps
	extends
		NonNativeButtonProps,
		MenuItemSharedProps,
		SohedraComponentProps<HTMLAttributes<HTMLDivElement>, MenuItemState, HTMLElement> {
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

/** The props of Menu.LinkItem. */
export interface MenuLinkItemProps
	extends
		MenuItemSharedProps,
		SohedraComponentProps<HTMLAnchorAttributes, MenuLinkItemState, HTMLElement> {
	/**
	 * Whether to close the menu when the item is clicked.
	 * @default false
	 */
	closeOnClick?: boolean | undefined;
}

/** Why a checkbox item's checked state changed. */
export type MenuCheckboxItemChangeEventReason = MenuRootChangeEventReason;

/** The details of a checkbox item's change, with `cancel()` to refuse it. */
export type MenuCheckboxItemChangeEventDetails = MenuRootChangeEventDetails;

/** The props of Menu.CheckboxItem. */
export interface MenuCheckboxItemProps
	extends
		NonNativeButtonProps,
		MenuItemSharedProps,
		SohedraComponentProps<HTMLAttributes<HTMLDivElement>, MenuCheckboxItemState, HTMLElement> {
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
	HTMLAttributes<HTMLSpanElement>,
	MenuCheckboxItemIndicatorState,
	HTMLSpanElement
> {
	/**
	 * Whether to keep the HTML element in the DOM when the checkbox item is not checked.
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
	HTMLAttributes<HTMLDivElement>,
	MenuRadioGroupState,
	HTMLDivElement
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
		options: ConstructorOptions<MenuRadioGroupProps<Value>>,
	): SvelteComponent<MenuRadioGroupProps<Value>> & {
		$$bindings?: "ref" | "value";
	};
	<Value = unknown>(
		this: void,
		internals: ComponentInternals,
		props: MenuRadioGroupProps<Value>,
	): ReturnType<Component<MenuRadioGroupProps<Value>>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "ref" | "value";
}

/** The props of Menu.RadioItem. */
export interface MenuRadioItemProps
	extends
		NonNativeButtonProps,
		MenuItemSharedProps,
		SohedraComponentProps<HTMLAttributes<HTMLDivElement>, MenuRadioItemState, HTMLElement> {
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
	HTMLAttributes<HTMLSpanElement>,
	MenuRadioItemIndicatorState,
	HTMLSpanElement
> {
	/**
	 * Whether to keep the HTML element in the DOM when the radio item is inactive.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Menu.Group. */
export interface MenuGroupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuGroupState,
	HTMLDivElement
> {}

/** The props of Menu.GroupLabel. */
export interface MenuGroupLabelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuGroupLabelState,
	HTMLDivElement
> {}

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
		NonNativeButtonProps,
		MenuItemSharedProps,
		SohedraComponentProps<HTMLAttributes<HTMLDivElement>, MenuSubmenuTriggerState, HTMLElement> {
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

export type {
	MenuClearProps,
	MenuEmptyProps,
	MenuFilter,
	MenuFilterOptions,
	MenuFilterProviderChangeEventDetails,
	MenuFilterProviderProps,
	MenuInputProps,
	MenuListProps,
} from "./menu-filter-types.js";

export type Menu = MenuRootView<WebTypes>;

export type KeyEvent = KeyboardEvent & { currentTarget: HTMLElement };

/** What a filterable submenu gives its trigger and popup. */
export interface MenuFilterSubmenuView {
	/** Where focus returns as the submenu closes: what held it in the parent, else the trigger. */
	returnElement(): HTMLElement | null;
	/** A key on the trigger: it moves along the parent, enters or leaves the submenu. */
	triggerKeyDown(event: KeyEvent): void;
	/** A key on the popup: the cross-axis close key leaves the submenu. */
	popupKeyDown(event: KeyboardEvent): void;
}

// Where the keyboard entered the submenu from: the element that held focus, and the trigger.
export interface ParentReference {
	readonly reference: HTMLElement;
	readonly trigger: HTMLElement;
}

/** What a plain submenu of a filterable parent adds to its popup. */
export interface MenuFilterParentHandoff {
	/** Real focus entering the submenu clears the parent's highlight. */
	readonly props: Props;
	/** Where focus returns as the submenu closes: the parent's input. */
	returnElement(): HTMLElement | null;
}

/** The Positioner, as Menu.Popup, Menu.Arrow and Menu.Viewport read it. */
export type MenuPositionerView = Pick<
	PositionerStore<WebTypes>,
	"state" | "popupState" | "arrowState" | "side" | "arrowElement" | "position" | "setArrowElement"
>;

/** The Portal, as Menu.Positioner reads it. */
export type MenuPortalView = Pick<PopupPortalStore<WebTypes>, "keepMounted">;

export type Filter = MenuFilterMode<WebTypes>;

/** What an item tells `useMenuItemWiring`, from its options function. */
export interface MenuItemWiringOptions {
	/** The `label` prop: the text typeahead and the filter match, else the rendered text. */
	readonly label: string | undefined;
	/** Whether the item renders a native button (never for a link). */
	readonly nativeButton: boolean;
	/** The item's rendered element, whose text is its label when it has none. */
	readonly element: HTMLElement | null;
	/** The `id` prop: the item's id, generated when unset, which the input points at. */
	readonly id: string | null | undefined;
}

/** What `useMenuItemWiring` returns. */
export interface MenuItemWiring {
	/** Whether the query keeps the item. */
	readonly matched: boolean;
	/** Whether the item renders: the query keeps it, or it is retained. */
	readonly visible: boolean;
	/** The item's handlers and attributes, merged in order: the part's own and the user's follow. */
	readonly props: Props;
	/** Button semantics, which wrap the handlers merged before them: last in the merge chain. */
	readonly after: (external: Props) => Props;
}
