import { DEV } from "esm-env";
import { untrack } from "svelte";

import type { CollectionStore } from "../../foundation/collection/index.js";
import {
	type AnyPlatformEvent,
	CommittedValue,
	type KeyInput,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	Timeout,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import type {
	HighlightInput,
	ListFocus,
	ListHighlightReport,
	ListNavigation,
} from "../../foundation/list/index.js";
import type { PopupTree, OpenChangeSource } from "../../foundation/popup-base/index.js";
import {
	connectHandle,
	PopupStore,
	type PopupRequest,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
} from "../../foundation/popup/index.js";
import { MENU_BEHAVIOR } from "./menu-behavior.js";
import { MenuFilterMode, type MenuFilterProviderPort } from "./menu-filter-mode.svelte.js";
import type { MenuHandle } from "./menu-handle.js";
import { MenuNavigation } from "./menu-navigation.svelte.js";
import { MenuOpenTimers } from "./menu-open-timers.js";
import type { MenuPressGesture } from "./menu-press-gesture.svelte.js";
import type { MenuPositionerPort, MenuRootView } from "./menu-root-view.js";
import {
	menuInitialReveal,
	type MenuParentRules,
	menuParentRules,
	menuPressOpen,
} from "./menu-rules.js";
import { MenuTreeNode } from "./menu-tree-node.svelte.js";
import type {
	MenuBackdropState,
	MenuInstantType,
	MenuKeyRelay,
	MenuParent,
	MenuPopupState,
	MenuPositionerState,
	MenuRootChangeEventDetails,
	MenuRootHighlightEventDetails,
	MenuRootOrientation,
	MenuTreeLocation,
	MenuTriggerData,
} from "./menu-types.js";

type Details<T extends PlatformTypes> = MenuRootChangeEventDetails<T>;

type Request<T extends PlatformTypes> = PopupRequest<Details<T>, OpenChangeSource>;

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
	/** The handle that controls the menu and its detached triggers. */
	readonly handle?: MenuHandle<Payload> | undefined;
}

/** What a menu is given once, from around its Root. */
export interface MenuStoreDeps<T extends PlatformTypes> extends Omit<PopupStoreDeps<T>, "nested"> {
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
	/** Whether the text runs right to left (the horizontal keys follow it). */
	readonly rtl: () => boolean;
	/** The Menu.FilterProvider around the Root, which makes the menu filterable; `null` for none. */
	readonly filter: MenuFilterProviderPort<T> | null;
	/** How the platform moves focus to an item and brings it into view. */
	readonly listFocus: ListFocus<T>;
	/** The platform's event for a change no event caused: a highlight an opening sets. */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

const MENU_KIND: PopupStoreKind = {
	name: "Menu",
	behavior: MENU_BEHAVIOR,
};

/** What a repeated open request is compared with: what the Root last rendered. */
interface CommittedOpen<T extends PlatformTypes> {
	readonly open: boolean;
	readonly trigger: T["element"] | null;
	readonly reason: string | null;
}

/**
 * A menu's state, shared by its parts through the web's `MenuRootContext`: the open pipeline with
 * its menu rules and its parent's rules, the press-and-release gesture, and the filter of a
 * filterable menu. It owns its highlight (`MenuNavigation`) and its node in the popup tree
 * (`MenuTreeNode`).
 */
export class MenuStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
> implements MenuRootView<T> {
	// 1. Inputs
	readonly #props: () => MenuStoreProps<Payload, T>;
	/** Where the Menu.Root sits: a menu, a menubar, a context menu or nothing. It never changes. */
	readonly rootParent: MenuParent<T>;
	/** Whether the Root is inside a ContextMenu.Root. */
	readonly inContextMenu: boolean;

	// 2. Owned objects
	/** The menu's popup: its open state and pipeline, triggers, hover and dismissal. */
	readonly popup: PopupStore<Payload, T, Details<T>, OpenChangeSource, MenuTriggerData<Payload, T>>;
	/** The items of the menu, in document order: its highlight's. */
	readonly collection: CollectionStore<T>;
	/** Arrow-key and pointer navigation of the items: its highlight's. */
	readonly listNavigation: ListNavigation<T>;
	/** Tells the app which item is highlighted (`onItemHighlighted`): its highlight's. */
	readonly highlightReport: ListHighlightReport<T, { label: string | undefined }>;
	/** The filter of a menu inside Menu.FilterProvider; `null` for a plain menu. */
	readonly filter: MenuFilterMode<T> | null;
	readonly #navigation: MenuNavigation<T>;
	readonly #node: MenuTreeNode<T>;
	readonly #timers: MenuOpenTimers;
	readonly #keyboardOpenReset: Timeout;
	readonly #committed: CommittedValue<CommittedOpen<T>>;

	#keyboardOpen = $state(false);
	#allowMouseEnter = $state(false);
	#hoverEnabled = $state(true);
	// Forwarded from the trigger that owns the menu.
	#closeDelay = $state(0);
	#triggerLocation: MenuTreeLocation<T> | null = $state.raw(null);
	#keyRelay: MenuKeyRelay<T> | undefined = $state.raw(undefined);
	// A plain menu's Menu.List: its element and its id.
	#listElement: T["element"] | null = $state.raw(null);
	#listId: string | undefined = $state(undefined);
	// Bookkeeping nothing renders: the instant type inherited for the initial reveal.
	#seededInstantType: MenuInstantType = undefined;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** What the menu's parent implies for its interactions and positioning. */
	readonly parentRules: MenuParentRules<T> = $derived.by(() => {
		const parent = this.parent;
		return menuParentRules<T>({
			type: parent.type,
			inContextMenu: this.inContextMenu,
			menubar: parent.type === "menubar" ? parent.menubar : null,
			parentMenuOrientation: parent.type === "menu" ? parent.store.orientation : undefined,
		});
	});
	/** Whether the menu ignores user interaction. A filterable submenu follows its parent's. */
	readonly disabled: boolean = $derived.by(
		() =>
			(this.#props().disabled ?? false) ||
			this.parentRules.disabledByMenubar ||
			(this.filter !== null && this.parent.type === "menu" && this.parent.store.disabled),
	);
	/** Whether the menu is modal: only a top-level one or a context menu's, `true` by default. */
	readonly modal: boolean = $derived.by(() => this.parentRules.modal(this.#props().modal));
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean = $derived.by(
		() => this.#props().highlightItemOnHover ?? true,
	);
	/** The arrow keys the items move with. */
	readonly orientation: MenuRootOrientation = $derived.by(
		() => this.#props().orientation ?? "vertical",
	);
	/** Whether the arrows wrap around the ends. */
	readonly loopFocus: boolean = $derived.by(() => this.#props().loopFocus ?? true);
	/** Whether the popup is modal now: modal, and not opened by hovering. */
	readonly popupModal: boolean = $derived.by(
		() => this.modal && this.popup.openChangeReason !== REASONS.triggerHover,
	);
	readonly #lockingModal: boolean = $derived.by(
		() => this.popupModal || this.parentRules.menubarModal,
	);
	/**
	 * Whether the Positioner renders the internal backdrop, while mounted: a modal top-level menu
	 * that wasn't opened by hovering, or any menu of a modal menubar.
	 */
	readonly internalBackdropMounted: boolean = $derived.by(
		() => this.popup.mounted && !this.parentRules.submenu && this.#lockingModal,
	);
	/** Whether typing jumps to an item: under a filter the input owns typing. */
	readonly typeaheadEnabled: boolean = $derived.by(() => !this.disabled && this.filter === null);
	/** Why the popup skips its transitions (`data-instant`). */
	readonly instant: MenuInstantType = $derived.by(() => {
		const instant = this.popup.instantType;
		return instant === "focus" ? undefined : instant;
	});
	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => MenuStoreProps<Payload, T>, deps: MenuStoreDeps<T>) {
		const parent = deps.parent;
		const parentStore = parent.type === "menu" ? parent.store : null;
		const scheduler = deps.platform.scheduler;
		this.#props = props;
		this.rootParent = parent;
		this.inContextMenu = deps.inContextMenu ?? false;
		// Untracked: a store can be built inside a reaction (a handle made in a `$derived`).
		const reveal = untrack(() =>
			menuInitialReveal(
				deps.open.value ?? props().defaultOpen,
				parentStore && {
					transitionStatus: parentStore.popup.transitionStatus,
					instantType: parentStore.instant,
				},
			),
		);
		this.popup = new PopupStore(props, {
			...deps,
			tree:
				parent.type === "menubar"
					? parent.menubar.tree
					: parent.type === "menu"
						? // Untracked: the store may be built inside a reaction.
							untrack(() => parent.store.tree)
						: deps.tree,
			nested: (deps.nested ?? false) || parent.type !== undefined || deps.parentNodeId !== null,
			animateInitialOpen: reveal.animateInitialOpen,
			kind: MENU_KIND,
			hooks: {
				open: (request) => this.#gate(request),
				close: (request) => this.#gate(request),
				opened: (request) => this.#accepted(request),
				closed: (request) => this.#accepted(request),
				// Also a bound `open`, which bypasses the pipeline: a closed menu hovers again, and the
				// next opening mustn't look like a keyboard one.
				openChanged: (open) => {
					this.#timers.openChanged(open);
					this.#node.openChanged(open);
					if (!open) {
						this.#keyboardOpen = false;
						this.#hoverEnabled = true;
					}
				},
				unmounted: () => {
					this.#allowMouseEnter = false;
				},
			},
			answers: {
				focusManagerModal: () => this.parentRules.focusModal,
				hoverPopupEnabled: () =>
					this.parentRules.hoverEnabled && this.#hoverEnabled && !this.disabled,
				closeDelay: () => this.#closeDelay,
				anchoredScrollLockEnabled: () => this.popup.open && this.#lockingModal,
				dismissProps: () => ({ enabled: !this.disabled }),
				dismissBubbles: () => ({
					escapeKey: (this.#props().closeParentOnEsc ?? false) && this.parent.type === "menu",
				}),
				triggerHoverEnabled: (openOnHover) => openOnHover,
				// Only the trigger the menu is open for renders focus guards; a menubar's never.
				hasTriggerFocusGuards: (triggerId) =>
					this.parent.type !== "menubar" && this.popup.activeTrigger.isOpenedBy(triggerId),
			},
			applyTriggerData: (data) => {
				this.#closeDelay = data.closeDelay;
				this.#triggerLocation = data.treeLocation;
				this.#keyRelay = data.keyRelay;
				this.#node.forward(data.menubar);
			},
		});
		this.#seededInstantType = reveal.instantType === "focus" ? undefined : reveal.instantType;
		this.popup.setInstantType(this.#seededInstantType);
		this.#timers = new MenuOpenTimers(scheduler, parent.type === "context-menu");
		this.#keyboardOpenReset = new Timeout(scheduler);
		this.#committed = new CommittedValue<CommittedOpen<T>>({
			// Untracked: the store may be built inside a reaction.
			initial: untrack(() => this.#committedNow()),
		});
		this.#node = new MenuTreeNode<T>({
			popup: this.popup,
			member: this,
			rootParent: parent,
			rootId: deps.rootId,
			tree: deps.tree,
			parentNodeId: deps.parentNodeId,
			triggerLocation: () => this.#triggerLocation,
			closeDelay: () => this.#closeDelay,
			childOpened: () => (this.#hoverEnabled = false),
			changeEvent: deps.changeEvent,
			scheduler,
		});
		this.#navigation = new MenuNavigation<T>(
			() => ({ onItemHighlighted: props().onItemHighlighted }),
			{
				menu: this,
				virtual: deps.filter !== null,
				rootParent: parent,
				rtl: deps.rtl,
				scheduler,
				order: deps.platform.order,
				listFocus: deps.listFocus,
				changeEvent: deps.changeEvent,
				keyRelay: () => {
					const current = this.parent;
					return this.#keyRelay ?? (current.type === "menu" ? current.store.keyRelay : undefined);
				},
			},
		);
		this.collection = this.#navigation.collection;
		this.listNavigation = this.#navigation.listNavigation;
		this.highlightReport = this.#navigation.highlightReport;
		this.filter = deps.filter
			? new MenuFilterMode<T>(deps.filter, {
					menu: this,
					platform: deps.platform,
					changeEvent: deps.changeEvent,
					rtl: deps.rtl,
				})
			: null;
		const nested = parent.type === "menu" || parent.type === "menubar";
		// Untracked: the store may be built inside a reaction.
		if (DEV && nested && untrack(() => props().modal) !== undefined) {
			warn(
				"The `modal` prop of a <Menu.Root> in a submenu or a menubar is ignored. Remove it; the menus of a menubar follow `modal` on <Menubar>.",
			);
		}
	}

	/** The highlighted item's index. */
	get activeIndex(): number | null {
		return this.#navigation.activeIndex;
	}

	/** The tree of nested popups the menu's node is in. */
	get tree(): PopupTree<T> | null {
		return this.popup.tree;
	}

	/**
	 * A plain menu's Menu.List, which takes the `menu` role from the popup and focus on a pointer
	 * opening; `null` without one.
	 */
	get listElement(): T["element"] | null {
		return this.#listElement;
	}

	/**
	 * The id the trigger `triggerId` points `aria-controls` at: a plain menu's list, which holds
	 * the items, else the popup; none while the popup isn't the trigger's.
	 */
	triggerPopupId(triggerId: string | undefined): string | undefined {
		const popupId = this.popup.triggerPopupId(triggerId);
		return popupId === undefined ? undefined : this.#listId || popupId;
	}

	/** The active trigger's element: typing moves between it and the popup. */
	get triggerElement(): T["element"] | null {
		return this.popup.activeTriggerElement;
	}

	/**
	 * Where the popup hands the keys it leaves: the active trigger's relay (a menubar's), or the
	 * parent menu's.
	 */
	get keyRelay(): MenuKeyRelay<T> | undefined {
		return this.#navigation.keyRelay;
	}

	/** The press-and-release gesture, shared with the parent menu or the menubar. */
	get pressGesture(): MenuPressGesture {
		return this.#node.pressGesture;
	}

	/** Whether the menu last opened from the keyboard or a screen reader's press. */
	get keyboardOpen(): boolean {
		return this.#keyboardOpen;
	}

	/** Whether the pointer moved over the trigger or the popup since the menu mounted. */
	get allowMouseEnter(): boolean {
		return this.#allowMouseEnter;
	}

	/** Whether hovering opens and closes the menu (off once a submenu opens or the popup is clicked). */
	get hoverEnabled(): boolean {
		return this.#hoverEnabled;
	}

	/** Whether a typeahead session is in progress (Space then types instead of pressing). */
	get typing(): boolean {
		return this.#navigation.typing;
	}

	/** Whether an outside press may close the menu now (a context menu waits after a long press). */
	get outsidePressAllowed(): boolean {
		return this.#timers.outsidePressAllowed;
	}

	/** Whether the Root's node in the popup tree is joined (its Positioner is mounted). */
	get joined(): boolean {
		return this.#node.joined;
	}

	/** The menu's parent now ({@link MenuTreeNode.parent}). */
	get parent(): MenuParent<T> {
		return this.#node.parent;
	}

	/** The root menu's id, which every menu of the tree marks its popup with. */
	get rootId(): string {
		return this.#node.rootId;
	}

	/**
	 * Where focus returns when this submenu closes from the keyboard, instead of its trigger: the
	 * input of a filterable parent, which holds real focus.
	 */
	get returnFocusTarget(): T["element"] | null | undefined {
		const root = this.rootParent;
		return root.type === "menu" ? (root.store.filter?.inputElement ?? undefined) : undefined;
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: MenuPositionerPort<T>): MenuPositionerState {
		return {
			...positioner.state,
			nested: this.parentRules.submenu,
			instant: this.instant,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: MenuPositionerPort<T>): MenuPopupState {
		return {
			...positioner.popupState,
			nested: this.parentRules.submenu,
			instant: this.instant,
		};
	}

	/** The Backdrop part's state. */
	get backdropState(): MenuBackdropState {
		return {
			open: this.popup.open,
			transitionStatus: this.popup.transitionStatus,
		};
	}

	/** Whether the item at `index` is highlighted. */
	isActive(index: number): boolean {
		return this.#navigation.isActive(index);
	}

	/** The open state a trigger press asks for (toggling, unless hover-opened a moment ago). */
	pressOpen(isActiveTrigger: boolean): boolean {
		return untrack(() =>
			menuPressOpen(
				this.popup.open && isActiveTrigger,
				this.popup.openEventType,
				this.#timers.stickIfOpen && this.parentRules.topLevel,
			),
		);
	}

	// 4. Intents
	/** A plain menu's Menu.List rendered `element` with `id`, or is gone (`null`). */
	setList = (element: T["element"] | null, id: string | undefined): void => {
		this.#listElement = element;
		this.#listId = element === null ? undefined : id;
	};

	/** A close from outside a trigger: `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.setOpen(false, details);

	/** Highlights the item at `index` (or none), moved by `input` for `onItemHighlighted`. */
	highlight = (index: number | null, input?: HighlightInput, event?: AnyPlatformEvent<T>): void =>
		this.#navigation.highlight(index, input, event);

	/** Highlights the item `element`, if it is one of the menu's. */
	highlightItem = (
		element: T["element"] | null,
		input: HighlightInput,
		event?: AnyPlatformEvent<T>,
	): void => this.#navigation.highlightItem(element, input, event);

	/** Steps the highlight from `item` with a main-axis arrow `key` ({@link MenuNavigation}). */
	stepHighlight = (
		item: T["element"] | null,
		key: string,
		event: AnyPlatformEvent<T>,
	): T["element"] | null => this.#navigation.stepHighlight(item, key, event);

	/** A key went down on the trigger or the popup: typing jumps to an item. */
	typeaheadKeyDown = (input: KeyInput, event: PlatformEvent<T, typeof REASONS.keyboard>): boolean =>
		this.#navigation.typeaheadKeyDown(input, event);

	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut = (staysInside: boolean): void =>
		this.#navigation.typeaheadFocusOut(staysInside);

	/** The pointer moved over the trigger or the popup (`overPopup`). */
	pointerMoved = (overPopup: boolean): void => {
		this.#allowMouseEnter = true;
		if (overPopup && this.parent.type === "menu") {
			this.#hoverEnabled = false;
		}
	};

	/** A click in the popup: a hover-opened menu stays open from now on. */
	popupClicked = (): void => {
		this.#hoverEnabled = false;
	};

	/** Adds the menu's node `id` to the popup tree; returns the removal ({@link MenuTreeNode}). */
	joinPopupTree = (id: string): (() => void) => this.#node.join(id);

	/** The pointer moved over the item `target`: the menu's other submenus close. */
	itemHovered = (target: T["element"] | null): void => this.#node.itemHovered(target);

	/** An item press or a canceled opening closes every open menu of the tree. */
	closeTree = <Reason extends typeof REASONS.itemPress | typeof REASONS.cancelOpen>(
		reason: Reason,
		event: PlatformEvent<T, Reason>,
	): void => this.#node.closeTree(reason, event);

	/**
	 * The initial reveal settled (or the menu closed): drops the inherited instant type, unless an
	 * open change already replaced it. A later bound `open` bypasses the pipeline, so a kept value
	 * would skip every later transition.
	 */
	#clearSeededInstantType(): void {
		const seeded = this.#seededInstantType;
		this.#seededInstantType = undefined;
		if (seeded !== undefined && this.popup.storedInstantType === seeded) {
			this.popup.setInstantType(undefined);
		}
	}

	#committedNow(): CommittedOpen<T> {
		return {
			open: this.popup.open,
			trigger: this.popup.activeTriggerElement,
			reason: this.popup.openChangeReason,
		};
	}

	// A change that repeats what the Root last rendered is refused, and so is the delayed touch
	// `click` of a focus open, and an outside press during a context menu's grace. A request that
	// names no trigger repeats nothing: a close after an open the app declined is still reported.
	#gate({ next, details, source }: Request<T>): boolean {
		const committed = this.#committed.current;
		const reason = details.reason;
		if (
			committed.open === next &&
			details.trigger === committed.trigger &&
			committed.reason === reason
		) {
			return false;
		}
		if (next) {
			return true;
		}
		if (
			reason !== REASONS.itemPress &&
			source.pointerType === "touch" &&
			!this.#timers.touchCloseAllowed
		) {
			return false;
		}
		return reason !== REASONS.outsidePress || this.outsidePressAllowed;
	}

	// An accepted change, after the commit: the timers, a keyboard opening, the menubar's group
	// instant type, and the end of the press that opened the tree.
	#accepted({ next, details, source }: Request<T>): void {
		const reason = details.reason;
		const parent = this.parent;
		const rightClick = parent.type === "context-menu" && next && parent.contextMenu.rightClickOpen;
		this.#timers.accepted(next, reason, rightClick);
		const keyboardClick =
			(reason === REASONS.triggerPress || reason === REASONS.itemPress) &&
			source.keyboardClick === true;
		this.#keyboardOpen = next && (reason === REASONS.listNavigation || keyboardClick);
		if (this.parentRules.groupsOpenChange(reason)) {
			this.popup.setInstantType("group");
		}
		if (!next && this.parentRules.topLevel) {
			this.pressGesture.reset();
		}
	}

	// 5. Lifetime
	/** Starts the store's effects. Called once by Menu.Root. */
	connect(): void {
		this.popup.connect();
		connectHandle(this, () => this.#props().handle);
		this.collection.connect();
		this.highlightReport.connect();
		this.filter?.connect();
		// What the Root renders, which a repeated request is compared with.
		this.#committed.follow(() => this.#committedNow());
		this.#node.connect();
		if (this.#seededInstantType !== undefined) {
			// The inherited instant type lasts until the initial reveal settles (a frame after the
			// enter transition's status clears, as the reveal's styles apply) or the menu closes.
			watch.pre([() => this.popup.open, () => this.popup.transitionStatus], ([open, status]) => {
				if (!open) {
					this.#clearSeededInstantType();
					return undefined;
				}
				if (status === "starting" || status === "ending") {
					return undefined;
				}
				return this.popup.platform.scheduler.frame(() => this.#clearSeededInstantType());
			});
		}
		// A keyboard opening an app's bound `open` ignored is forgotten a task later, once the
		// binding could have caught up, so the app's next opening doesn't look like one.
		watch.pre([() => this.popup.open, () => this.#keyboardOpen], ([open, keyboardOpen]) => {
			if (!open && keyboardOpen) {
				this.#keyboardOpenReset.start(0, () => {
					if (!this.popup.open) {
						this.#keyboardOpen = false;
					}
				});
			}
		});
		// A typing session ends when the menu opens or closes.
		watch(
			() => this.popup.open,
			(open) => this.#navigation.openChanged(open),
		);
		// Pending timers never outlive the menu.
		$effect(() => () => {
			this.#timers.stop();
			this.#keyboardOpenReset.clear();
		});
		this.#navigation.connect();
	}
}
