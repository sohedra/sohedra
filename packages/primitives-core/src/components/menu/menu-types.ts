import type { RovingFocus } from "../../foundation/composite/index.js";
import type {
	FilterQueryChangeDetails,
	FilterQueryChangeReason,
} from "../../foundation/filter/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformEvent,
	PlatformTypes,
	Point,
	REASONS,
	InstantType,
} from "../../foundation/kernel/index.js";
import type { PopupTree } from "../../foundation/popup-base/index.js";
import type { PopupTriggerData } from "../../foundation/popup/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { ContextMenuAnchorRect, ContextMenuItemReleaseSource } from "../context-menu/index.js";
import type { MenuPressGesture } from "./menu-press-gesture.svelte.js";
import type { MenuRootView } from "./menu-root-view.js";

/** The state of Menu.Root, which its `children` receive. */
export interface MenuRootState {}

/** Why the menu opened or closed. */
export type MenuRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.focusOut
	| typeof REASONS.listNavigation
	| typeof REASONS.escapeKey
	| typeof REASONS.itemPress
	| typeof REASONS.closePress
	| typeof REASONS.siblingOpen
	| typeof REASONS.cancelOpen
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type MenuRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	MenuRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** Why the highlighted item changed. */
export type MenuRootHighlightEventReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

export type MenuRootHighlightEventDetails<T extends PlatformTypes> = GenericEventDetails<
	MenuRootHighlightEventReason,
	{
		/** The highlighted item's `label` prop, or its text content when the prop is not set. */
		label: string | undefined;
	},
	T
>;

/** The visual orientation of a menu: the arrow keys its items move with. */
export type MenuRootOrientation = "horizontal" | "vertical";

/** Why the menu skips its transitions (`data-instant`). */
export type MenuInstantType = Exclude<InstantType, "focus">;

/** A menubar as a menu's rules read it. */
export interface MenubarParentFacts<T extends PlatformTypes = PlatformTypes> {
	/** Whether an open menu locks the page scroll and blocks pointer input outside the menubar. */
	readonly modal: boolean;
	/** Whether every trigger and menu of the menubar ignores user interaction. */
	readonly disabled: boolean;
	/** The axis the menubar's triggers move on; the other one opens a menu. */
	readonly orientation: MenuRootOrientation;
	/** The menubar element, cut out of a modal menu's backdrop so its triggers stay pressable. */
	readonly contentElement: T["element"] | null;
}

/** A menubar, as its menus and triggers read it. The menubar store implements it. */
export interface MenubarView<
	T extends PlatformTypes = PlatformTypes,
> extends MenubarParentFacts<T> {
	/** The menubar element's id: the root owner id of its menus. */
	readonly rootId: string;
	/** The popup tree of the menus: an opening menu closes its siblings. */
	readonly tree: PopupTree<T>;
	/** Shared with its menus: a press that opened one may activate an item on release. */
	readonly pressGesture: MenuPressGesture;
	/** Whether one of its menus is open. */
	readonly hasSubmenuOpen: boolean;
	/** The roving tab stop between the triggers, which register with its collection. */
	readonly roving: RovingFocus<T>;
	/** The menu `menu` opened or closed, for `reason`. */
	menuOpenChanged(menu: object, open: boolean, reason: string | null): void;
	/** The menu `menu` left the menubar. */
	forget(menu: object): void;
}

/** A context menu, as its menu, trigger and parts read it. The context menu store implements it. */
export interface ContextMenuRootView<T extends PlatformTypes = PlatformTypes> {
	/** Where the menu is anchored: the pointer, or a fingertip square on touch. */
	readonly anchor: ContextMenuAnchorRect;
	/** Whether a right click opened the menu. */
	readonly rightClickOpen: boolean;
	/** The internal backdrop element, if rendered. */
	readonly internalBackdrop: T["element"] | null;
	/** The ContextMenu.Backdrop element, if rendered. */
	readonly backdrop: T["element"] | null;
	/** The menu opens at `point`, by a touch's long press or a right click. */
	openAt(point: Point, touch: boolean): void;
	/** A mouse release on an item; returns whether it may activate it. */
	itemReleased(release: ContextMenuItemReleaseSource): boolean;
	setInternalBackdrop(element: T["element"] | null): void;
	setBackdrop(element: T["element"] | null): void;
}

/**
 * What encloses a menu: nothing (a top-level menu), another menu (a submenu), a menubar, or a
 * context menu (the menu ContextMenu.Root renders, opened at the pointer).
 */
export type MenuParent<T extends PlatformTypes = PlatformTypes> =
	| { readonly type: undefined }
	| { readonly type: "menu"; readonly store: MenuRootView<T> }
	| { readonly type: "menubar"; readonly menubar: MenubarView<T> }
	| {
			readonly type: "context-menu";
			readonly contextMenu: ContextMenuRootView<T>;
	  };

/** What a menu's parent rules read: the parent's type and, in a menubar, the menubar. */
export interface MenuParentFacts<T extends PlatformTypes = PlatformTypes> {
	readonly type: MenuParent["type"];
	/** Whether the menu is inside a ContextMenu.Root: its own menu, a submenu of it, or any menu in it. */
	readonly inContextMenu: boolean;
	/** The menubar the menu belongs to now, or `null`. */
	readonly menubar: MenubarParentFacts<T> | null;
	/** A submenu's parent menu orientation. */
	readonly parentMenuOrientation?: MenuRootOrientation | undefined;
}

/** Where a trigger renders in the popup tree: a menu open from it joins that tree. */
export interface MenuTreeLocation<T extends PlatformTypes = PlatformTypes> {
	/** The tree around the trigger, or `null` outside any popup. */
	readonly tree: PopupTree<T> | null;
	/** The node the trigger renders in, in `tree`. */
	readonly parentNodeId: string | null;
}

/** What a Menu.Trigger forwards to its menu while it owns it. */
export interface MenuTriggerData<
	Payload,
	T extends PlatformTypes = PlatformTypes,
> extends PopupTriggerData<Payload> {
	/** Whether the trigger is disabled. */
	readonly disabled: boolean;
	/** Whether hovering the trigger opens the menu. */
	readonly openOnHover: boolean;
	/** How long the pointer rests on the trigger before hovering opens the menu. */
	readonly delay: number;
	/** How long the menu waits before a hover close. */
	readonly closeDelay: number;
	/** Where the trigger renders in the popup tree. */
	readonly treeLocation: MenuTreeLocation<T>;
	/**
	 * The menubar the trigger sits in, or `null`: a detached trigger in a menubar makes the menu the
	 * menubar's while it owns it. Absent, the Root's parent applies.
	 */
	readonly menubar?: MenubarView<T> | null | undefined;
	/**
	 * The menubar's key handling, which the menu's popup and its submenus' popups hand the keys
	 * they leave: a trigger in a menubar gives it, as the menu may render outside the menubar.
	 */
	readonly keyRelay?: MenuKeyRelay<T> | undefined;
}

/** Key handling a menu's popup hands the keys it leaves (a menubar's moves between its menus). */
export type MenuKeyRelay<T extends PlatformTypes = PlatformTypes> = (
	event: PlatformEvent<T, typeof REASONS.keyboard>,
) => void;

/** What a menu's open change tells the other menus of its tree. */
export interface MenuNodeOpenChangeDetails {
	readonly open: boolean;
	readonly reason: string | null;
	readonly nodeId: string | undefined;
	readonly parentNodeId: string | null;
}

/** The events the menus of one popup tree share. */
export type MenuTreeEventMap<T extends PlatformTypes = PlatformTypes> = {
	/** A menu opened or closed. */
	nodeOpenChange: MenuNodeOpenChangeDetails;
	/** The pointer moved over an item of the menu at `nodeId`: other branches of it close. */
	nodeItemHover: {
		readonly nodeId: string | undefined;
		readonly target: T["element"] | null;
	};
	/** An item was pressed, or a press that opened a menu was canceled: each open menu closes. */
	treeClose: {
		readonly details: () => ChangeEventDetails<
			typeof REASONS.itemPress | typeof REASONS.cancelOpen,
			{},
			T
		>;
	};
};

/** The state of Menu.Trigger. */
export interface MenuTriggerState {
	/** Whether the menu is currently open and was opened by this trigger. */
	open: boolean;
	/** Whether the trigger is disabled. */
	disabled: boolean;
}

/** The state of Menu.Portal. */
export interface MenuPortalState {}

/** The state of Menu.Positioner. */
export interface MenuPositionerState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether the component is nested. */
	nested: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: MenuInstantType;
}

/** The state of Menu.Popup. */
export interface MenuPopupState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the menu is currently open. */
	open: boolean;
	/** Whether the component is nested. */
	nested: boolean;
	/** Whether transitions should be skipped. */
	instant: MenuInstantType;
}

/** The state of Menu.Arrow. */
export interface MenuArrowState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** The state of Menu.Backdrop. */
export interface MenuBackdropState {
	/** Whether the menu is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Menu.Viewport. */
export interface MenuViewportState {
	/** The direction the content moved in when the active trigger changed. */
	activationDirection: string | undefined;
	/** Whether the viewport is transitioning between contents. */
	transitioning: boolean;
	/** Whether transitions should be skipped. */
	instant: MenuInstantType;
}

/** The state of Menu.Item. */
export interface MenuItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

/** The state of Menu.LinkItem. */
export interface MenuLinkItemState {
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

/** The state of Menu.CheckboxItem. */
export interface MenuCheckboxItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** Whether the checkbox item is currently ticked. */
	checked: boolean;
}

/** The state of Menu.CheckboxItemIndicator. */
export interface MenuCheckboxItemIndicatorState {
	/** Whether the checkbox item is currently ticked. */
	checked: boolean;
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Menu.RadioGroup. */
export interface MenuRadioGroupState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Menu.RadioItem. */
export interface MenuRadioItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** Whether the radio item is currently selected. */
	checked: boolean;
}

/** The state of Menu.RadioItemIndicator. */
export interface MenuRadioItemIndicatorState {
	/** Whether the radio item is currently selected. */
	checked: boolean;
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Menu.Group. */
export interface MenuGroupState {}

/** The state of Menu.GroupLabel. */
export interface MenuGroupLabelState {}

/** The state of Menu.SubmenuRoot. */
export interface MenuSubmenuRootState {}

/** The state of Menu.SubmenuTrigger. */
export interface MenuSubmenuTriggerState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
	/** Whether the menu is currently open. */
	open: boolean;
}

/** The state of Menu.FilterProvider. */
export interface MenuFilterProviderState {}

/** The state of Menu.Input. */
export interface MenuInputState {
	/** Whether the input shows its focus ring: cleared when keyboard navigation highlights an item. */
	highlighted: boolean;
}

/** The state of Menu.List. */
export interface MenuListState {}

/** The state of Menu.Clear. */
export interface MenuClearState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of Menu.Empty. */
export interface MenuEmptyState {}

/** Why the filter query changed. */
export type MenuFilterProviderChangeEventReason = FilterQueryChangeReason;

/** The details of a filter query change, with `cancel()` to refuse it. */
export type MenuFilterProviderChangeEventDetails<T extends PlatformTypes> =
	FilterQueryChangeDetails<T>;
