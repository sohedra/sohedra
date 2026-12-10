import type { CollectionStore } from "../../foundation/collection/index.js";
import type {
	AnyPlatformEvent,
	KeyInput,
	PlatformEvent,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { HighlightInput, ListNavigation } from "../../foundation/list/index.js";
import type { PopupTree } from "../../foundation/popup-base/index.js";
import type { PopupView } from "../../foundation/popup/index.js";
import type { PositionerStore } from "../../foundation/position/index.js";
import type { MenuFilterMode } from "./menu-filter-mode.svelte.js";
import type { MenuPressGesture } from "./menu-press-gesture.svelte.js";
import type { MenuParentRules } from "./menu-rules.js";
import type {
	MenuBackdropState,
	MenuInstantType,
	MenuKeyRelay,
	MenuParent,
	MenuPopupState,
	MenuPositionerState,
	MenuRootChangeEventDetails,
	MenuRootOrientation,
} from "./menu-types.js";

/** The Positioner a menu's part sits in, as the menu reads it for the part's state. */
export type MenuPositionerPort<T extends PlatformTypes = PlatformTypes> = Pick<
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
	readonly collection: CollectionStore<T>;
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
	readonly typeaheadEnabled: boolean;
	readonly internalBackdropMounted: boolean;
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
	positionerState(positioner: MenuPositionerPort<T>): MenuPositionerState;
	popupState(positioner: MenuPositionerPort<T>): MenuPopupState;
	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean;
	/** The open state a press on a trigger asks for. */
	pressOpen(isActiveTrigger: boolean): boolean;

	// Its intents
	setList(element: T["element"] | null, id: string | undefined): void;
	close(details: Omit<MenuRootChangeEventDetails<T>, "preventUnmountOnClose">): boolean;
	highlight(index: number | null, input?: HighlightInput, event?: AnyPlatformEvent<T>): void;
	highlightItem(
		element: T["element"] | null,
		input: HighlightInput,
		event?: AnyPlatformEvent<T>,
	): void;
	stepHighlight(
		item: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): T["element"] | null;
	typeaheadKeyDown(input: KeyInput, event: PlatformEvent<T, typeof REASONS.keyboard>): boolean;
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
