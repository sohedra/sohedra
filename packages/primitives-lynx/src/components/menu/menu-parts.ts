import { createMenuHandle, MenuHandle } from "@sohedra/primitives-core/menu";

import MenuArrow from "./menu-arrow.svelte";
import MenuBackdrop from "./menu-backdrop.svelte";
import MenuCheckboxItemIndicator from "./menu-checkbox-item-indicator.svelte";
import MenuCheckboxItem from "./menu-checkbox-item.svelte";
import MenuClear from "./menu-clear.svelte";
import MenuEmpty from "./menu-empty.svelte";
import MenuFilterProvider from "./menu-filter-provider.svelte";
import type {
	MenuClearProps,
	MenuClearState,
	MenuEmptyProps,
	MenuEmptyState,
	MenuFilterProviderChangeEventDetails,
	MenuFilterProviderChangeEventReason,
	MenuFilterProviderProps,
	MenuFilterProviderState,
	MenuInputProps,
	MenuInputState,
} from "./menu-filter-types.js";
import MenuGroupLabel from "./menu-group-label.svelte";
import MenuGroup from "./menu-group.svelte";
import MenuInput from "./menu-input.svelte";
import MenuItem from "./menu-item.svelte";
import MenuList from "./menu-list.svelte";
import MenuPopup from "./menu-popup.svelte";
import MenuPortal from "./menu-portal.svelte";
import MenuPositioner from "./menu-positioner.svelte";
import MenuRadioGroup from "./menu-radio-group.svelte";
import MenuRadioItemIndicator from "./menu-radio-item-indicator.svelte";
import MenuRadioItem from "./menu-radio-item.svelte";
import MenuRoot from "./menu-root.svelte";
import MenuSubmenuRoot from "./menu-submenu-root.svelte";
import MenuSubmenuTrigger from "./menu-submenu-trigger.svelte";
import MenuTrigger from "./menu-trigger.svelte";
import type {
	MenuCheckboxItemChangeEventDetails,
	MenuCheckboxItemChangeEventReason,
	MenuCheckboxItemIndicatorProps,
	MenuCheckboxItemIndicatorState,
	MenuCheckboxItemProps,
	MenuCheckboxItemState,
	MenuRadioGroupChangeEventDetails,
	MenuRadioGroupChangeEventReason,
	MenuRadioGroupComponent,
	MenuRadioGroupProps,
	MenuRadioGroupState,
	MenuRadioItemIndicatorProps,
	MenuRadioItemIndicatorState,
	MenuRadioItemProps,
	MenuRadioItemState,
	MenuSubmenuRootChangeEventDetails,
	MenuSubmenuRootChangeEventReason,
	MenuSubmenuRootProps,
	MenuSubmenuRootState,
	MenuSubmenuTriggerProps,
	MenuSubmenuTriggerState,
	MenuArrowProps,
	MenuArrowState,
	MenuBackdropProps,
	MenuBackdropState,
	MenuGroupLabelProps,
	MenuGroupLabelState,
	MenuGroupProps,
	MenuGroupState,
	MenuItemProps,
	MenuItemState,
	MenuListProps,
	MenuListState,
	MenuPopupProps,
	MenuPopupState,
	MenuPortalProps,
	MenuPortalState,
	MenuPositionerProps,
	MenuPositionerState,
	MenuRootActions,
	MenuRootChangeEventDetails,
	MenuRootChangeEventReason,
	MenuRootComponent,
	MenuRootHighlightEventDetails,
	MenuRootHighlightEventReason,
	MenuRootOrientation,
	MenuRootProps,
	MenuRootState,
	MenuTriggerComponent,
	MenuTriggerProps,
	MenuTriggerState,
	MenuViewportProps,
	MenuViewportState,
} from "./menu-types.js";
import MenuViewport from "./menu-viewport.svelte";

/** Groups all parts of the menu. Doesn't render its own element. */
export const Root: MenuRootComponent = MenuRoot;
export declare namespace Root {
	export type State = MenuRootState;
	export type Props<Payload = unknown> = MenuRootProps<Payload>;
	export type Actions = MenuRootActions;
	export type ChangeEventReason = MenuRootChangeEventReason;
	export type ChangeEventDetails = MenuRootChangeEventDetails;
	export type HighlightEventReason = MenuRootHighlightEventReason;
	export type HighlightEventDetails = MenuRootHighlightEventDetails;
	export type Orientation = MenuRootOrientation;
}

/** A button that opens the menu. Renders a `<view>` element. */
export const Trigger: MenuTriggerComponent = MenuTrigger;
export declare namespace Trigger {
	export type Props<Payload = unknown> = MenuTriggerProps<Payload>;
	export type State = MenuTriggerState;
}

/** A portal element that moves the popup to a layer above the app. Renders a `<view>` element. */
export const Portal = MenuPortal;
export declare namespace Portal {
	export type State = MenuPortalState;
	export type Props = MenuPortalProps;
}

/** Positions the menu popup against the trigger. Renders a `<view>` element. */
export const Positioner = MenuPositioner;
export declare namespace Positioner {
	export type State = MenuPositionerState;
	export type Props = MenuPositionerProps;
}

/** A container for the menu items. Renders a `<view>` element. */
export const Popup = MenuPopup;
export declare namespace Popup {
	export type State = MenuPopupState;
	export type Props = MenuPopupProps;
}

/** Displays an element positioned against the menu anchor. Renders a `<view>` element. */
export const Arrow = MenuArrow;
export declare namespace Arrow {
	export type State = MenuArrowState;
	export type Props = MenuArrowProps;
}

/** An overlay displayed beneath the menu popup. Renders a `<view>` element. */
export const Backdrop = MenuBackdrop;
export declare namespace Backdrop {
	export type State = MenuBackdropState;
	export type Props = MenuBackdropProps;
}

/** A viewport for displaying content transitions. Renders a `<view>` element. */
export const Viewport = MenuViewport;
export declare namespace Viewport {
	export type State = MenuViewportState;
	export type Props = MenuViewportProps;
}

/** An individual interactive item in the menu. Renders a `<view>` element. */
export const Item = MenuItem;
export declare namespace Item {
	export type State = MenuItemState;
	export type Props = MenuItemProps;
}

/** A menu item that toggles a setting on or off. Renders a `<view>` element. */
export const CheckboxItem = MenuCheckboxItem;
export declare namespace CheckboxItem {
	export type State = MenuCheckboxItemState;
	export type Props = MenuCheckboxItemProps;
	export type ChangeEventReason = MenuCheckboxItemChangeEventReason;
	export type ChangeEventDetails = MenuCheckboxItemChangeEventDetails;
}

/** Indicates whether the checkbox item is ticked. Renders a `<view>` element. */
export const CheckboxItemIndicator = MenuCheckboxItemIndicator;
export declare namespace CheckboxItemIndicator {
	export type State = MenuCheckboxItemIndicatorState;
	export type Props = MenuCheckboxItemIndicatorProps;
}

/** Groups related radio items. Renders a `<view>` element. */
export const RadioGroup: MenuRadioGroupComponent = MenuRadioGroup;
export declare namespace RadioGroup {
	export type Props<Value = unknown> = MenuRadioGroupProps<Value>;
	export type State = MenuRadioGroupState;
	export type ChangeEventReason = MenuRadioGroupChangeEventReason;
	export type ChangeEventDetails = MenuRadioGroupChangeEventDetails;
}

/** A menu item that works like a radio button in a given group. Renders a `<view>` element. */
export const RadioItem = MenuRadioItem;
export declare namespace RadioItem {
	export type State = MenuRadioItemState;
	export type Props = MenuRadioItemProps;
}

/** Indicates whether the radio item is selected. Renders a `<view>` element. */
export const RadioItemIndicator = MenuRadioItemIndicator;
export declare namespace RadioItemIndicator {
	export type State = MenuRadioItemIndicatorState;
	export type Props = MenuRadioItemIndicatorProps;
}

/** Groups all parts of a submenu. Doesn't render its own element. */
export const SubmenuRoot = MenuSubmenuRoot;
export declare namespace SubmenuRoot {
	export type Props = MenuSubmenuRootProps;
	export type State = MenuSubmenuRootState;
	export type ChangeEventReason = MenuSubmenuRootChangeEventReason;
	export type ChangeEventDetails = MenuSubmenuRootChangeEventDetails;
}

/** A menu item that opens a submenu. Renders a `<view>` element. */
export const SubmenuTrigger = MenuSubmenuTrigger;
export declare namespace SubmenuTrigger {
	export type State = MenuSubmenuTriggerState;
	export type Props = MenuSubmenuTriggerProps;
}

/** Groups related menu items with the corresponding label. Renders a `<view>` element. */
export const Group = MenuGroup;
export declare namespace Group {
	export type State = MenuGroupState;
	export type Props = MenuGroupProps;
}

/** An accessible label that is automatically associated with its parent group. Renders a `<view>` element. */
export const GroupLabel = MenuGroupLabel;
export declare namespace GroupLabel {
	export type State = MenuGroupLabelState;
	export type Props = MenuGroupLabelProps;
}

/** A scroller for the items of a long menu. Renders a `<scroll-view>` element. */
export const List = MenuList;
export declare namespace List {
	export type State = MenuListState;
	export type Props = MenuListProps;
}

/** A separator element accessible to screen readers. Renders a `<view>` element. */
export { Separator } from "../separator/separator-parts.js";
export { createMenuHandle as createHandle, MenuHandle as Handle };

/**
 * Enables filtering for the menu it wraps. Add `Menu.Input` to the popup and place its items in
 * `Menu.List`. Doesn't render its own element.
 */
export const FilterProvider = MenuFilterProvider;
export declare namespace FilterProvider {
	export type State = MenuFilterProviderState;
	export type Props = MenuFilterProviderProps;
	export type ChangeEventReason = MenuFilterProviderChangeEventReason;
	export type ChangeEventDetails = MenuFilterProviderChangeEventDetails;
}

/**
 * A search field that filters the menu items. Requires the menu to be wrapped in
 * `Menu.FilterProvider`. Renders an `<input>` element.
 */
export const Input = MenuInput;
export declare namespace Input {
	export type State = MenuInputState;
	export type Props = MenuInputProps;
}

/**
 * A button that clears the input text. Requires the menu to be wrapped in `Menu.FilterProvider`.
 * Renders a `<view>` element when the input has text.
 */
export const Clear = MenuClear;
export declare namespace Clear {
	export type State = MenuClearState;
	export type Props = MenuClearProps;
}

/**
 * A message shown when the menu has no matching items. Requires the menu to be wrapped in
 * `Menu.FilterProvider`. Renders a `<view>` element.
 */
export const Empty = MenuEmpty;
export declare namespace Empty {
	export type State = MenuEmptyState;
	export type Props = MenuEmptyProps;
}

/**
 * Returns text filters for a filterable select's `filter`: by default they ignore case, accents
 * and punctuation.
 */
export { useTextFilter as useFilter } from "../../foundation/filter/index.js";
