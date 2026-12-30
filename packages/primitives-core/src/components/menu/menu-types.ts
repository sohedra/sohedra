import type { OrderedItems } from "../../foundation/collection/index.js";
import type { RovingFocus } from "../../foundation/composite/index.js";
import type {
	FilterQueryChangeDetails,
	FilterQueryChangeReason,
	FilterQueryProps,
	FilterMatch,
	FilterQueryPopupView,
} from "../../foundation/filter/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformEvent,
	PlatformTypes,
	Point,
	REASONS,
	InstantType,
	AnyPlatformEvent,
	KeyFacts,
	Bound,
	Scheduler,
	OrderService,
	FocusFacts,
	InteractionEventType,
	Platform,
} from "../../foundation/kernel/index.js";
import type {
	ListNavigation,
	HighlightModality,
	ListPopupView,
	ListFocus,
} from "../../foundation/list/index.js";
import type { PopupTree, OpenChangeFacts } from "../../foundation/popup-base/index.js";
import type {
	PopupTriggerData,
	PopupView,
	PopupStore,
	PopupRequest,
	PopupStoreProps,
	PopupStoreDeps,
} from "../../foundation/popup/index.js";
import type { Align, Side, PositionerStore } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { ContextMenuAnchorRect, ContextMenuItemReleaseFacts } from "../context-menu/index.js";
import type { MenuFilterMode } from "./menu-filter-mode.svelte.js";
import type { MenuHandle } from "./menu-handle.js";
import type { MenuPressGesture } from "./menu-press-gesture.svelte.js";

/* oxlint-disable max-lines -- One idea: Menu's types, public and internal, in the one file its folder keeps them. */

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
export interface MenubarParentInput<T extends PlatformTypes = PlatformTypes> {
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
> extends MenubarParentInput<T> {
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
	itemReleased(release: ContextMenuItemReleaseFacts): boolean;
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
export interface MenuParentInput<T extends PlatformTypes = PlatformTypes> {
	readonly type: MenuParent["type"];
	/** Whether the menu is inside a ContextMenu.Root: its own menu, a submenu of it, or any menu in it. */
	readonly inContextMenu: boolean;
	/** The menubar the menu belongs to now, or `null`. */
	readonly menubar: MenubarParentInput<T> | null;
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

/** What the platform knows about the release that ends a press on a trigger. */
export interface MenuPressRelease {
	/** Whether the release is on the trigger or in its menu's popup. */
	readonly insideTriggerOrPopup: boolean;
	/** Whether the release is within the trigger's bounds (a pointer released over its edge). */
	readonly withinTriggerBounds: boolean;
	/** The menu tree (`data-rootownerid`) of the popup the release is in, if any. */
	readonly rootOwnerId: string | null;
}

/** What a menu's parent implies for its interactions and positioning ({@link menuParentRules}). */
export interface MenuParentRules<T extends PlatformTypes = PlatformTypes> {
	/** A top-level menu: it has no parent. */
	readonly topLevel: boolean;
	/** A submenu: its parent is another menu. */
	readonly submenu: boolean;
	/** A context menu's own menu, opened at the pointer. */
	readonly atPointer: boolean;
	/** Whether the menu takes focus when it opens (a submenu's comes from list navigation). */
	readonly takesFocus: boolean;
	/** Whether focus is trapped in the popup (a context menu has no trigger to tab back to). */
	readonly focusModal: boolean;
	/**
	 * Whether hovering the popup keeps a hover-opened menu open: a context menu never hover-opens,
	 * and a menubar's menus switch by hovering their triggers instead.
	 */
	readonly hoverEnabled: boolean;
	/** Whether an arrow key on the trigger opens the menu (a context menu has no such trigger). */
	readonly openOnArrowKeyDown: boolean;
	/** Whether Tab closes the menu as Shift+Tab does: a context menu's focus trap would hold it. */
	readonly closeOnTab: boolean;
	/** Whether the popup is positioned `fixed`: every menu inside a context menu. */
	readonly fixedPosition: boolean;
	/** The menubar the menu belongs to, or `null`. */
	readonly menubar: MenubarParentInput<T> | null;
	/** Whether the menu belongs to a modal menubar: it locks the scroll and renders the backdrop. */
	readonly menubarModal: boolean;
	/** Whether the menubar disables the menu. */
	readonly disabledByMenubar: boolean;
	/** The orientation of the list around the menu: the menubar's, or the parent menu's. */
	readonly parentOrientation: MenuRootOrientation | undefined;
	/** The side when none is given: beside a submenu's trigger or a vertical menubar, else below. */
	readonly defaultSide: Side;
	/** The alignment when none is given: a submenu, a menubar's menu and one at the pointer start. */
	readonly defaultAlign: Align;
	/**
	 * Whether the menu is modal: a top-level menu or a context menu's, `true` unless `modal` says.
	 * A menubar's menus follow the menubar instead ({@link menubarModal}).
	 */
	modal(given: boolean | undefined): boolean;
	/**
	 * Whether the menu returns focus when it closes, whatever its trigger: a top-level or context
	 * menu always, a menubar's unless an outside press closed it.
	 */
	returnsFocus(closeReason: string | null): boolean;
	/**
	 * Whether list navigation treats the menu as nested (the cross-axis close key hands back to the
	 * parent): a menubar's menu always, a submenu unless it navigates virtually.
	 */
	listNested(virtual: boolean): boolean;
	/** Whether an open change skips transitions as one of a group: moving between a menubar's menus. */
	groupsOpenChange(reason: string | null | undefined): boolean;
	/** The arrow padding: always `0` at the pointer, else the given one. */
	arrowPadding(given: number | undefined): number | undefined;
	/**
	 * The default offsets at the pointer, which start the popup just off it, unless a side or a
	 * centered alignment is asked. `null` when the given offsets (or none) apply.
	 */
	pointerOffsets(side: Side | undefined, align: Align): { side: number; align: number } | null;
	/**
	 * The element cut out of the internal backdrop, so it stays pressable: a menubar's menu cuts
	 * out the whole menubar, any other menu its trigger.
	 */
	backdropCutout(trigger: T["element"] | null): T["element"] | null;
}

/** What a trigger reads from the menubar it sits in. */
export interface MenuTriggerInput {
	readonly menubar: {
		readonly hasSubmenuOpen: boolean;
		readonly disabled: boolean;
	} | null;
}

/** The event a mouse press on a trigger opens or closes its menu on. */
export type MenuTriggerPressEvent = "mousedown" | "click";

/** What the menubar a Menu.Trigger sits in implies for the trigger ({@link menuTriggerRules}). */
export interface MenuTriggerRules {
	/** Whether the trigger is an item of a menubar: `role="menuitem"`, no focus guards. */
	readonly inMenubar: boolean;
	/**
	 * Whether, while hover-open, only the trigger and the popup take pointer input. A menubar's
	 * other triggers must stay hoverable, so it never blocks.
	 */
	readonly blockPointerEvents: boolean;
	/** Whether the trigger ignores user interaction: its own `disabled`, its menu's or menubar's. */
	disabled(own: boolean, menuDisabled: boolean): boolean;
	/** Whether hovering may open the menu: `openOnHover`, else while the menubar has one open. */
	openOnHover(given: boolean | undefined): boolean;
	/**
	 * Whether hovering the trigger opens the menu now: in a menubar only while another of its menus
	 * is open, and not when this trigger's menu is already the mounted one.
	 */
	hoverOpens(openOnHover: boolean, disabled: boolean, mountedByThis: boolean): boolean;
	/** How long the pointer rests before hovering opens: none in a menubar, which switches at once. */
	restMs(delay: number): number;
	/**
	 * The event a mouse press acts on: a menubar's open trigger closes its menu on `click` (so a
	 * press can still slide onto an item), every other press on `mousedown`.
	 */
	pressEvent(openedByThis: boolean): MenuTriggerPressEvent;
	/**
	 * Whether the `click` that ends a press which opened the menu on `mousedown` is ignored: in a
	 * menubar, where `click` would close it again.
	 */
	ignoresClickAfterOpening(openedByThis: boolean): boolean;
	/** Whether focusing the trigger opens its menu: while the menubar has a menu open. */
	focusOpens(disabled: boolean): boolean;
}

/**
 * What an open change means for a filterable submenu's keyboard path: closed by Escape (focus
 * returns to the parent's highlight), opened by an arrow key, or by a press with no pointer (a
 * key's or a screen reader's, `keyboardClick`); `null` for any other change.
 */
export type MenuFilterSubmenuOpenChange = "escape-close" | "key-open" | "keyboard-press-open";

/** The Positioner a menu's part sits in, as the menu reads it for the part's state. */
export type MenuRootPositionerView<T extends PlatformTypes = PlatformTypes> = Pick<
	PositionerStore<T>,
	"state" | "popupState"
>;

/** A menu's popup, as its parts read it. */
export interface MenuPopupView<T extends PlatformTypes = PlatformTypes> extends PopupView<T> {
	/** The popup element's id when the Popup part gives none. */
	readonly defaultPopupId: string;
}

/**
 * A menu, as its parts, its submenus and its triggers read it, whatever its payload type. The
 * menu store implements it; the menu's context holds it.
 */
export interface MenuRootView<T extends PlatformTypes = PlatformTypes> {
	// Its place
	/** Where the Menu.Root sits. */
	readonly rootParent: MenuParent<T>;
	/** The menu's parent now: the Root's, or the one its trigger forwarded. */
	readonly parent: MenuParent<T>;
	/** What the menu's parent implies for its interactions and positioning. */
	readonly parentRules: MenuParentRules<T>;
	/** Whether the menu is inside a ContextMenu.Root. */
	readonly inContextMenu: boolean;
	/** The context menu that the menu is, or is a submenu of; `null` for any other, also one inside it. */
	readonly contextMenu: ContextMenuRootView<T> | null;
	/** The root menu's id, which every menu of the tree marks its popup with. */
	readonly rootId: string;
	/** The tree of nested popups the menu's node is in. */
	readonly tree: PopupTree<T> | null;
	/** Whether the Root's node in the popup tree is joined (its Positioner is mounted). */
	readonly joined: boolean;

	// Its blocks
	/** The menu's popup. */
	readonly popup: MenuPopupView<T>;
	/** The items of the menu, in document order. */
	readonly collection: OrderedItems<T>;
	/** Arrow-key and pointer navigation of the items. */
	readonly listNavigation: ListNavigation<T>;
	/** The filter of a menu inside Menu.FilterProvider; `null` for a plain menu. */
	readonly filter: MenuFilterMode<T> | null;
	/** The press-and-release gesture, shared with the parent menu or the menubar. */
	readonly pressGesture: MenuPressGesture;

	// Its state
	readonly disabled: boolean;
	readonly modal: boolean;
	readonly highlightItemOnHover: boolean;
	readonly orientation: MenuRootOrientation;
	readonly loopFocus: boolean;
	/** Whether the text runs right to left: the horizontal keys follow it. */
	readonly rtl: boolean;
	readonly typeaheadEnabled: boolean;
	readonly internalBackdropMounted: boolean;
	readonly backdropPassesPointer: boolean;
	readonly instant: MenuInstantType;
	readonly backdropState: MenuBackdropState;
	/** The highlighted item's index. */
	readonly activeIndex: number | null;
	/** A plain menu's Menu.List; `null` without one. */
	readonly listElement: T["element"] | null;
	/** The active trigger's element. */
	readonly triggerElement: T["element"] | null;
	/** Where the popup hands the keys it leaves. */
	readonly keyRelay: MenuKeyRelay<T> | undefined;
	/** Whether the keyboard or a screen reader's press opened the menu. */
	readonly keyboardOpen: boolean;
	/** Whether the pointer moved since the menu opened: a resting pointer doesn't open submenus. */
	readonly allowMouseEnter: boolean;
	/** Whether the menu opens on hover now. */
	readonly hoverEnabled: boolean;
	/** Whether a typeahead session is in progress. */
	readonly typing: boolean;
	/** Where focus returns when the menu closes by a key, instead of the trigger. */
	readonly returnFocusTarget: T["element"] | null | undefined;
	/** The id the trigger `triggerId` points `aria-controls` at. */
	triggerPopupId(triggerId: string | undefined): string | undefined;
	positionerState(positioner: MenuRootPositionerView<T>): MenuPositionerState;
	popupState(positioner: MenuRootPositionerView<T>): MenuPopupState;
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** The open state a press on a trigger asks for. */
	pressOpen(isActiveTrigger: boolean): boolean;

	// Its intents
	setList(element: T["element"] | null, id: string | undefined): void;
	close(details: Omit<MenuRootChangeEventDetails<T>, "preventUnmountOnClose">): boolean;
	highlight(index: number | null, input?: HighlightModality, event?: AnyPlatformEvent<T>): void;
	highlightItem(
		element: T["element"] | null,
		input: HighlightModality,
		event?: AnyPlatformEvent<T>,
	): void;
	stepHighlight(
		item: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): T["element"] | null;
	typeaheadKeyDown(input: KeyFacts, event: PlatformEvent<T, typeof REASONS.keyboard>): boolean;
	typeaheadFocusOut(staysInside: boolean): void;
	pointerMoved(overPopup: boolean): void;
	popupClicked(): void;
	joinPopupTree(id: string): () => void;
	itemHovered(target: T["element"] | null): void;
	closeTree<Reason extends typeof REASONS.itemPress | typeof REASONS.cancelOpen>(
		reason: Reason,
		event: PlatformEvent<T, Reason>,
	): void;
}

/** The Menu.FilterProvider props the filter reads. Its `value` binding comes beside them. */
export interface MenuFilterProps<T extends PlatformTypes> extends FilterQueryProps<T> {
	/** The match: `undefined` for the locale's, `null` when the app filters the items itself. */
	readonly filter: FilterMatch | null | undefined;
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always" | undefined;
	/** The locale the default match compares in. */
	readonly locale: unknown;
}

/** What Menu.FilterProvider hands the menu it wraps. */
export interface MenuFilterProviderView<T extends PlatformTypes> {
	/** The provider's props. */
	readonly props: () => MenuFilterProps<T>;
	/** The `value` binding: the query. */
	readonly value: Bound<string | undefined>;
}

/** The menu a filter belongs to, as the filter reads it. Its names are the menu store's own. */
export interface MenuFilterModeMenuView {
	readonly popup: FilterQueryPopupView;
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** Highlights the item at `index`, or none. */
	highlight(index: number | null): void;
	readonly collection: { readonly elements: readonly unknown[] };
	/** The arrow keys the menu's items move with. */
	readonly orientation: MenuRootOrientation;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
	/** Whether the keyboard opened the menu (an arrow key, or a press without a pointer). */
	readonly keyboardOpen: boolean;
}

/** What a menu's filter is given once, by the menu. */
export interface MenuFilterModeDeps<T extends PlatformTypes> {
	/** The menu the filter belongs to. */
	readonly menu: MenuFilterModeMenuView;
	/** The services the filter uses: the collator for its matching. */
	readonly platform: Pick<Platform<T>, "locale" | "events">;
}

/** The menu an item sits in, as the item reads it. Its names are the menu store's own. */
export interface MenuItemMenuView<T extends PlatformTypes> {
	/** The menu's items in document order, which the item joins. */
	readonly collection: OrderedItems<T>;
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** Whether a typeahead session is in progress (Space then types instead of pressing). */
	readonly typing: boolean;
	/** Whether the menu filters: its input holds real focus, so no item is a tab stop. */
	readonly filter: object | null;
	/** The press-and-release gesture: whether a release on an item activates it. */
	readonly pressGesture: { readonly allowed: boolean };
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** The pointer moved over the item `target`: the menu's other submenus close. */
	itemHovered(target: T["element"] | null): void;
	/** An item press closes every open menu of the tree. */
	closeTree(
		reason: typeof REASONS.itemPress,
		event: PlatformEvent<T, typeof REASONS.itemPress>,
	): void;
}

/** The context menu an item sits in, as the item reads it. */
export interface MenuItemContextMenuView {
	/** A mouse release on an item; returns whether it may activate it. */
	itemReleased(release: ContextMenuItemReleaseFacts): boolean;
}

/** The props of an item the store reads. */
export interface MenuItemStoreProps {
	/** Whether the item ignores user interaction (its parents' are added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
}

/** What an item is given once, when it is built. */
export interface MenuItemStoreDeps<T extends PlatformTypes> {
	/** The menu the item is in. */
	readonly menu: MenuItemMenuView<T>;
	/** The context menu around the menu, whose opening release has its own rules; `null` outside. */
	readonly contextMenu: MenuItemContextMenuView | null;
	/**
	 * What the item is: a link is never disabled, and a release never activates a submenu trigger,
	 * which opens its submenu instead. @default "item"
	 */
	readonly kind?: MenuItemKind | undefined;
}

/** What a menu item is: a plain, checkbox or radio item, a link, or a submenu trigger. */
export type MenuItemKind = "item" | "link" | "submenu-trigger";

/** A checkbox or radio item, as its indicator reads it. */
export interface MenuCheckedItemView {
	/** Whether the item is ticked: the indicator shows while it is. */
	readonly checked: boolean;
	/** The indicator's state, at its `transitionStatus`. */
	indicatorState(indicator: {
		readonly transitionStatus: MenuCheckboxItemIndicatorState["transitionStatus"];
	}): MenuCheckboxItemIndicatorState;
}

/** The props of Menu.CheckboxItem the store reads. */
export interface MenuCheckboxItemStoreProps<T extends PlatformTypes> {
	/** Whether the item ignores user interaction (the menu's is added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
	/** Whether the item is initially ticked. */
	readonly defaultChecked: boolean | undefined;
	/** Called with a proposed checked state, before it is written. */
	readonly onCheckedChange:
		| ((checked: boolean, details: MenuRootChangeEventDetails<T>) => void)
		| undefined;
}

/** What a checkbox item is given once, when it is built. */
export interface MenuCheckboxItemStoreDeps<T extends PlatformTypes> {
	/** The `checked` binding. */
	readonly checked: Bound<boolean | undefined>;
	/** The menu the item is in. */
	readonly menu: MenuItemMenuView<T>;
	/** The context menu around the menu; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuView | null;
}

/** The filter of a filterable menu, as a group reads it. */
export interface MenuGroupFilterView {
	/** Whether the query left no items in `group`. */
	isGroupHidden(group: object): boolean;
}

/** What a group is given once, when it is built. */
export interface MenuGroupStoreDeps {
	/** The id of the label the group assumes before its Menu.GroupLabel claims one. */
	readonly labelId: string;
	/** The menu's filter; `null` in a plain menu. */
	readonly filter: MenuGroupFilterView | null;
}

/** The menu's props its highlight reads. */
export interface MenuNavigationProps<T extends PlatformTypes> {
	/** Called with the highlighted item (`undefined` for none) each time it changes. */
	readonly onItemHighlighted:
		| ((item: T["element"] | undefined, details: MenuRootHighlightEventDetails<T>) => void)
		| undefined;
}

/** The menu, as its highlight reads it. Its names are the menu store's own. */
export interface MenuNavigationMenuView<T extends PlatformTypes> {
	readonly popup: Pick<
		ListPopupView<T>,
		"open" | "positionerElement" | "anchorElement" | "setOpen"
	>;
	/** Where focus returns when the list closes by a key, instead of the trigger. */
	readonly returnFocusTarget: T["element"] | null | undefined;
	readonly disabled: boolean;
	readonly loopFocus: boolean;
	readonly orientation: MenuRootOrientation;
	/** Whether the text runs right to left (the horizontal keys follow it). */
	readonly rtl: boolean;
	readonly highlightItemOnHover: boolean;
	/** Whether the keyboard or a screen reader's press opened the menu. */
	readonly keyboardOpen: boolean;
	/** Whether typing jumps to an item. */
	readonly typeaheadEnabled: boolean;
	readonly parentRules: Pick<
		MenuParentRules<T>,
		"listNested" | "openOnArrowKeyDown" | "closeOnTab" | "parentOrientation"
	>;
	/** The filter of a filterable menu, whose input holds real focus. */
	readonly filter: { readonly allowEscape: boolean; readonly resetOnPointerLeave: boolean } | null;
}

/** What a menu's highlight is given once, by the menu. */
export interface MenuNavigationDeps<T extends PlatformTypes> {
	/** The menu. */
	readonly menu: MenuNavigationMenuView<T>;
	/** Whether the menu is filterable: its input holds real focus while the highlight moves. */
	readonly virtual: boolean;
	/** Where the Menu.Root sits; a submenu hands the keys that step its parent to it. */
	readonly rootParent: MenuParent<T>;
	/** The platform's frames and timers: typing sessions time out. */
	readonly scheduler: Scheduler;
	/** Orders the items as the document does. */
	readonly order: OrderService<T>;
	/** How the platform moves focus to an item and brings it into view. */
	readonly listFocus: ListFocus<T>;
	/** Where focus is on the platform. */
	readonly focusRecord: FocusFacts<T>;
	/** The platform's event for a change no event caused: a highlight an opening sets. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** Where the popup hands the keys it leaves: the active trigger's relay, else the parent's. */
	readonly keyRelay: () => MenuKeyRelay<T> | undefined;
}

/** The menu's popup, as its node in the popup tree reads it. */
export type MenuTreeNodePopupView<T extends PlatformTypes> = Pick<
	PopupStore<unknown, T, MenuRootChangeEventDetails<T>>,
	| "open"
	| "heardOpen"
	| "nodeId"
	| "tree"
	| "openChangeReason"
	| "activeTriggerElement"
	| "moveNode"
	| "joinPopupTree"
	| "setOpen"
>;

/** What a menu's node is given once, by the menu. */
export interface MenuTreeNodeDeps<T extends PlatformTypes> {
	/** The menu's popup. */
	readonly popup: MenuTreeNodePopupView<T>;
	/** The menu the node is for: its menubar tracks it by identity. */
	readonly member: object;
	/** Where the Menu.Root sits: a menu, a menubar, a context menu or nothing. */
	readonly rootParent: MenuParent<T>;
	/** The menu's own id: the root owner id of a top-level menu's tree. */
	readonly rootId: string;
	/** The tree the Root renders in. */
	readonly tree: PopupTree<T> | null;
	/** The node the Root renders in, in `tree` (a popover's Positioner around it). */
	readonly parentNodeId: string | null;
	/** Where the trigger that owns the menu renders in the popup tree, if it said. */
	readonly triggerLocation: () => MenuTreeLocation<T> | null;
	/** How long a sibling's hover waits before it closes the menu (its trigger's `closeDelay`). */
	readonly closeDelay: () => number;
	/** A submenu of this menu opened: hovering no longer closes this one. */
	readonly childOpened: () => void;
	/** The platform's event for a change no event caused: a close by a sibling or the parent. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** The platform's timers. */
	readonly scheduler: Scheduler;
}

export type Details<T extends PlatformTypes> = MenuRootChangeEventDetails<T>;

export type Request<T extends PlatformTypes> = PopupRequest<Details<T>, OpenChangeFacts>;

/** The Menu.Root props the store reads. The `open` binding is one of the deps. */
export interface MenuStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	Details<T>
> {
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the open menu locks the page scroll and blocks outside presses. */
	readonly modal: boolean | undefined;
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean | undefined;
	/** Called with the highlighted item (`undefined` for none) each time it changes. */
	readonly onItemHighlighted:
		| ((item: T["element"] | undefined, details: MenuRootHighlightEventDetails<T>) => void)
		| undefined;
	/** The arrow keys the items move with. */
	readonly orientation: MenuRootOrientation | undefined;
	/** Whether the arrows wrap around the ends. */
	readonly loopFocus: boolean | undefined;
	/** Whether Escape in a submenu also closes its parents. */
	readonly closeParentOnEsc: boolean | undefined;
	/** Whether the text runs right to left (the horizontal keys follow it). */
	readonly rtl: boolean;
	/** The handle that controls the menu and its detached triggers. */
	readonly handle?: MenuHandle<Payload> | undefined;
}

/** What a menu is given once, from around its Root. */
export interface MenuStoreDeps<T extends PlatformTypes> extends Omit<PopupStoreDeps<T>, "nested"> {
	/** The platform: the popup's services, and order, focus and locale for the items and filter. */
	readonly platform: Pick<
		Platform<T>,
		"scheduler" | "events" | "tree" | "order" | "focus" | "locale"
	>;
	/** Whether the Root is nested in another popup (a dialog's); a submenu always is. */
	readonly nested?: boolean | undefined;
	/** What encloses the Root: another menu, a menubar, a context menu, or nothing. */
	readonly parent: MenuParent<T>;
	/** Whether the Root is inside a ContextMenu.Root. @default false */
	readonly inContextMenu?: boolean | undefined;
	/** The menu's own id: the root owner id (`data-rootownerid`) of a top-level menu's tree. */
	readonly rootId: string;
	/** The node the Root renders in, in `tree` (a popover's Positioner around it). */
	readonly parentNodeId: string | null;
	/** The Menu.FilterProvider around the Root, which makes the menu filterable; `null` for none. */
	readonly filter: MenuFilterProviderView<T> | null;
	/** How the platform moves focus to an item and brings it into view. */
	readonly listFocus: ListFocus<T>;
}

/** What a repeated open request is compared with: what the Root last rendered. */
export interface CommittedOpen<T extends PlatformTypes> {
	readonly open: boolean;
	readonly trigger: T["element"] | null;
	readonly reason: string | null;
}

/** A Menu.RadioGroup, as its radio items read it, whatever its value type. */
export interface MenuRadioGroupView<T extends PlatformTypes = PlatformTypes> {
	/** The selected value. */
	readonly value: unknown;
	/** Whether the whole group ignores user interaction. */
	readonly disabled: boolean;
	/** Selects the item value `value`; `false` when `onValueChange` canceled it. */
	select(value: unknown, details: MenuRootChangeEventDetails<T>): boolean;
}

/** The props of Menu.RadioGroup the store reads. */
export interface MenuRadioGroupStoreProps<T extends PlatformTypes, Value> {
	/** The value selected at first. */
	readonly defaultValue: Value | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: Value, details: MenuRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the whole group ignores user interaction. */
	readonly disabled: boolean;
}

/** What a radio group is given once, when it is built. */
export interface MenuRadioGroupStoreDeps<Value> {
	/** The `value` binding. */
	readonly value: Bound<Value | undefined>;
	/** The id of the label the group assumes before its Menu.GroupLabel claims one. */
	readonly labelId: string;
	/** The menu's filter; `null` in a plain menu. */
	readonly filter: MenuGroupFilterView | null;
}

/** The props of Menu.RadioItem the store reads. */
export interface MenuRadioItemStoreProps {
	/** The value the item selects. */
	readonly value: unknown;
	/** Whether the item ignores user interaction (its group's and the menu's are added). */
	readonly disabled: boolean;
	/** Whether a press closes the menu tree. */
	readonly closeOnClick: boolean;
}

/** What a radio item is given once, when it is built. */
export interface MenuRadioItemStoreDeps<T extends PlatformTypes> {
	/** The menu the item is in. */
	readonly menu: MenuItemMenuView<T>;
	/** The context menu around the menu; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuView | null;
	/** The radio group the item is in. */
	readonly group: MenuRadioGroupView<T>;
}

/** The submenu a trigger opens, as the trigger reads it. Its names are the menu store's own. */
export interface MenuSubmenuTriggerSubmenuView<T extends PlatformTypes> {
	readonly popup: {
		readonly open: boolean;
		readonly activeTriggerElement: T["element"] | null;
		readonly openEventType: InteractionEventType | undefined;
		/** Opens or closes the submenu. Returns whether the change went through. */
		setOpen(open: boolean, details: ChangeEventDetails<typeof REASONS.none, {}, T>): boolean;
	};
	/** Whether the submenu ignores user interaction. */
	readonly disabled: boolean;
	/** Whether the submenu opens on hover now: not while one of its own submenus is open. */
	readonly hoverEnabled: boolean;
}

/** The menu a submenu trigger is an item of, as the trigger reads it. */
export interface MenuSubmenuTriggerParentView<T extends PlatformTypes> extends MenuItemMenuView<T> {
	/** Whether the pointer highlights the item it enters. */
	readonly highlightItemOnHover: boolean;
	/** Highlights the item at `index` (or none), moved by `input`. */
	highlight(index: number | null, input?: HighlightModality, event?: unknown): void;
}

/** The props of Menu.SubmenuTrigger the store reads. */
export interface MenuSubmenuTriggerStoreProps {
	/** Whether the trigger ignores user interaction (the submenu's and the parent's are added). */
	readonly disabled: boolean;
	/** Whether the pointer resting on the trigger opens the submenu. */
	readonly openOnHover: boolean;
	/** Whether the parent's query keeps the trigger; always without a filter. */
	readonly matched: boolean;
}

/** What a submenu trigger is given once, when it is built. */
export interface MenuSubmenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The submenu it opens. */
	readonly submenu: MenuSubmenuTriggerSubmenuView<T>;
	/** The menu whose list it is an item of. */
	readonly parent: MenuSubmenuTriggerParentView<T>;
	/** The context menu around the menus; `null` outside one. */
	readonly contextMenu: MenuItemContextMenuView | null;
	/** The platform's event for a close no native event carries. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/** The menu a Menu.Trigger opens, as the trigger reads it. Its names are the menu store's own. */
export interface MenuTriggerMenuView<T extends PlatformTypes> {
	readonly popup: {
		readonly open: boolean;
		readonly openChangeReason: string | null;
		readonly activeTriggerElement: T["element"] | null;
		readonly activeTrigger: {
			isOpenedBy(triggerId: string | undefined): boolean;
			isMountedBy(triggerId: string | undefined): boolean;
		};
	};
	/** Whether the menu ignores user interaction. */
	readonly disabled: boolean;
	/** The root menu's id, which every popup of the tree is marked with. */
	readonly rootId: string;
	/** The press-and-release gesture of the menu tree. */
	readonly pressGesture: {
		press(open: boolean): boolean;
		release(source: MenuPressRelease, rootId: string): boolean;
	};
	/** The open state a press on a trigger asks for. */
	pressOpen(isActiveTrigger: boolean): boolean;
	/** A canceled opening closes every open menu of the tree. */
	closeTree(
		reason: typeof REASONS.cancelOpen,
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
	): void;
}

/** The menubar a Menu.Trigger sits in, as the trigger reads it. */
export interface MenuTriggerMenubarView<T extends PlatformTypes> {
	/** Whether the menubar ignores user interaction. */
	readonly disabled: boolean;
	/** Whether one of the menubar's menus is open. */
	readonly hasSubmenuOpen: boolean;
	/** The menubar's roving tab stop, whose items its triggers are. */
	readonly roving: {
		readonly collection: OrderedItems<T>;
		highlightsOnHover(index: number, disabled: boolean): boolean;
	};
}

/** The props of Menu.Trigger the store reads. */
export interface MenuTriggerStoreProps {
	/** The trigger's id. */
	readonly id: string;
	/** Whether the trigger ignores user interaction (the menu's and the menubar's are added). */
	readonly disabled: boolean;
	/** Whether hovering may open the menu; unset in a menubar: while one of its menus is open. */
	readonly openOnHover: boolean | undefined;
	/** How long the pointer rests on the trigger before hovering opens the menu. */
	readonly delay: number;
}

/** What a Menu.Trigger is given once, when it is built. */
export interface MenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The menu it opens now: its Root's, or its handle's, which may attach later. */
	readonly menu: () => MenuTriggerMenuView<T>;
	/** The menubar it sits in, which decides for it; `null` outside one. */
	readonly menubar: MenuTriggerMenubarView<T> | null;
}
