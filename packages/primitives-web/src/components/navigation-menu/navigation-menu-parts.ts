// NavigationMenu's parts, as the `NavigationMenu` namespace: each part and its types.
import NavigationMenuArrow from "./navigation-menu-arrow.svelte";
import NavigationMenuBackdrop from "./navigation-menu-backdrop.svelte";
import NavigationMenuContent from "./navigation-menu-content.svelte";
import NavigationMenuIcon from "./navigation-menu-icon.svelte";
import NavigationMenuItem from "./navigation-menu-item.svelte";
import NavigationMenuLink from "./navigation-menu-link.svelte";
import NavigationMenuList from "./navigation-menu-list.svelte";
import NavigationMenuPopup from "./navigation-menu-popup.svelte";
import NavigationMenuPortal from "./navigation-menu-portal.svelte";
import NavigationMenuPositioner from "./navigation-menu-positioner.svelte";
import NavigationMenuRoot from "./navigation-menu-root.svelte";
import NavigationMenuTrigger from "./navigation-menu-trigger.svelte";
import type {
	NavigationMenuArrowProps,
	NavigationMenuArrowState,
	NavigationMenuBackdropProps,
	NavigationMenuBackdropState,
	NavigationMenuContentProps,
	NavigationMenuContentState,
	NavigationMenuIconProps,
	NavigationMenuIconState,
	NavigationMenuItemProps,
	NavigationMenuItemState,
	NavigationMenuLinkProps,
	NavigationMenuLinkState,
	NavigationMenuListProps,
	NavigationMenuListState,
	NavigationMenuPopupProps,
	NavigationMenuPopupState,
	NavigationMenuPortalProps,
	NavigationMenuPortalState,
	NavigationMenuPositionerProps,
	NavigationMenuPositionerState,
	NavigationMenuRootActions,
	NavigationMenuRootChangeEventDetails,
	NavigationMenuRootChangeEventReason,
	NavigationMenuRootComponent,
	NavigationMenuRootProps,
	NavigationMenuRootState,
	NavigationMenuRootValue,
	NavigationMenuTriggerProps,
	NavigationMenuTriggerState,
	NavigationMenuViewportProps,
	NavigationMenuViewportState,
} from "./navigation-menu-types.js";
import NavigationMenuViewport from "./navigation-menu-viewport.svelte";

export const Root: NavigationMenuRootComponent = NavigationMenuRoot;
export declare namespace Root {
	export type State = NavigationMenuRootState;
	// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
	export type Props<TValue = any> = NavigationMenuRootProps<TValue>;
	// oxlint-disable-next-line typescript/no-explicit-any -- the original's public default
	export type Value<TValue = any> = NavigationMenuRootValue<TValue>;
	export type Actions = NavigationMenuRootActions;
	export type ChangeEventReason = NavigationMenuRootChangeEventReason;
	export type ChangeEventDetails = NavigationMenuRootChangeEventDetails;
}

export const List = NavigationMenuList;
export declare namespace List {
	export type State = NavigationMenuListState;
	export type Props = NavigationMenuListProps;
}

export const Item = NavigationMenuItem;
export declare namespace Item {
	export type State = NavigationMenuItemState;
	export type Props = NavigationMenuItemProps;
}

export const Content = NavigationMenuContent;
export declare namespace Content {
	export type State = NavigationMenuContentState;
	export type Props = NavigationMenuContentProps;
}

export const Trigger = NavigationMenuTrigger;
export declare namespace Trigger {
	export type State = NavigationMenuTriggerState;
	export type Props = NavigationMenuTriggerProps;
}

export const Portal = NavigationMenuPortal;
export declare namespace Portal {
	export type State = NavigationMenuPortalState;
	export type Props = NavigationMenuPortalProps;
}

export const Positioner = NavigationMenuPositioner;
export declare namespace Positioner {
	export type State = NavigationMenuPositionerState;
	export type Props = NavigationMenuPositionerProps;
}

export const Popup = NavigationMenuPopup;
export declare namespace Popup {
	export type State = NavigationMenuPopupState;
	export type Props = NavigationMenuPopupProps;
}

export const Viewport = NavigationMenuViewport;
export declare namespace Viewport {
	export type State = NavigationMenuViewportState;
	export type Props = NavigationMenuViewportProps;
}

export const Backdrop = NavigationMenuBackdrop;
export declare namespace Backdrop {
	export type State = NavigationMenuBackdropState;
	export type Props = NavigationMenuBackdropProps;
}

export const Arrow = NavigationMenuArrow;
export declare namespace Arrow {
	export type State = NavigationMenuArrowState;
	export type Props = NavigationMenuArrowProps;
}

export const Link = NavigationMenuLink;
export declare namespace Link {
	export type State = NavigationMenuLinkState;
	export type Props = NavigationMenuLinkProps;
}

export const Icon = NavigationMenuIcon;
export declare namespace Icon {
	export type State = NavigationMenuIconState;
	export type Props = NavigationMenuIconProps;
}
