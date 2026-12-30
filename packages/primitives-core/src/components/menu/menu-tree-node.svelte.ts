import { untrack } from "svelte";

import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import type { PopupTree } from "../../foundation/popup-base/index.js";
import { MenuPressGesture } from "./menu-press-gesture.svelte.js";
import { menuParentCloseReason } from "./menu-rules.js";
import { menuTreeEvents } from "./menu-tree-events.js";
import type {
	MenuNodeOpenChangeDetails,
	MenuParent,
	MenuRootChangeEventReason,
	MenuTreeLocation,
	MenubarView,
	MenuTreeNodePopupView,
	MenuTreeNodeDeps,
} from "./menu-types.js";

/**
 * A menu's node in the popup tree: where it joins (its trigger's tree, else its Root's), and the
 * events between the menus of the tree. A sibling opening closes it, a closing parent closes it,
 * an item hovered elsewhere in the parent closes it after the close delay, and an item press
 * closes the whole tree. The menu owns it.
 */
export class MenuTreeNode<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #popup: MenuTreeNodePopupView<T>;
	readonly #deps: MenuTreeNodeDeps<T>;

	// 2. Owned objects
	// An item hovered elsewhere in the parent closes the submenu after its close delay.
	readonly #branchClose: Timeout;
	readonly #ownPressGesture: MenuPressGesture | null;
	#joined = $state(false);
	#closesLater = $state(false);
	// The menubar (or none) the trigger that owns the menu forwarded.
	#forwardedParent: MenuParent<T> | null = $state.raw(null);

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/**
	 * The menu's parent now: the Root's, unless the trigger that owns a menu that is neither a
	 * submenu nor a context menu's forwarded another (a detached trigger inside or outside a
	 * menubar).
	 */
	readonly parent: MenuParent<T> = $derived.by(() => {
		const root = this.#deps.rootParent;
		if (root.type === "menu" || root.type === "context-menu") {
			return root;
		}
		return this.#forwardedParent ?? root;
	});
	/** The root menu's id, which every menu of the tree marks its popup with. */
	readonly rootId: string = $derived.by(() => {
		const parent = this.parent;
		if (parent.type === "menu") {
			return parent.store.rootId;
		}
		return parent.type === "menubar" ? parent.menubar.rootId : this.#deps.rootId;
	});
	/** The menubar the menu belongs to now, or `null`. */
	readonly #menubar: MenubarView<T> | null = $derived.by(() => {
		const parent = this.parent;
		return parent.type === "menubar" ? parent.menubar : null;
	});
	/** Where the menu's node goes in the popup tree: its trigger's tree, else its Root's. */
	readonly location: MenuTreeLocation<T> = $derived.by(() => {
		const parent = this.parent;
		if (parent.type === "menu") {
			return { tree: parent.store.tree, parentNodeId: this.#deps.parentNodeId };
		}
		const trigger = this.#popup.activeTriggerElement === null ? null : this.#deps.triggerLocation();
		if (trigger?.tree) {
			return trigger;
		}
		const tree = parent.type === "menubar" ? parent.menubar.tree : this.#deps.tree;
		return { tree, parentNodeId: this.#deps.parentNodeId };
	});

	/** Pure: reads no context. */
	constructor(deps: MenuTreeNodeDeps<T>) {
		this.#popup = deps.popup;
		this.#deps = deps;
		this.#branchClose = new Timeout(deps.scheduler);
		const root = deps.rootParent.type;
		this.#ownPressGesture =
			root === undefined || root === "context-menu"
				? new MenuPressGesture({ scheduler: deps.scheduler })
				: null;
	}

	/** The press-and-release gesture of the tree: the parent menu's or the menubar's, else its own. */
	get pressGesture(): MenuPressGesture {
		const parent = this.parent;
		if (parent.type === "menu") {
			return parent.store.pressGesture;
		}
		if (parent.type === "menubar") {
			return parent.menubar.pressGesture;
		}
		// A top-level or context menu's own; a forwarded menubar leaves it unused.
		return this.#ownPressGesture as MenuPressGesture;
	}

	/** Whether the Root's node in the popup tree is joined (its Positioner is mounted). */
	get joined(): boolean {
		return this.#joined;
	}

	/** Whether the menu waits for its close delay: the pointer is over another item of the parent. */
	get closesLater(): boolean {
		return this.#closesLater;
	}

	// 4. Intents
	/**
	 * Adds the menu's node `id` to the popup tree where {@link location} puts it, and keeps it there
	 * as that changes. Returns the removal. The Positioner calls it while mounted.
	 */
	join = (id: string): (() => void) => {
		const { tree, parentNodeId } = untrack(() => this.location);
		this.#popup.moveNode(tree, parentNodeId);
		const leave = this.#popup.joinPopupTree(id, parentNodeId);
		this.#joined = true;
		return () => {
			this.#joined = false;
			leave();
		};
	};

	/** The pointer moved over the item `target` of this menu: its other items' submenus close. */
	itemHovered = (target: T["element"] | null): void => {
		const tree = this.#popup.tree;
		if (tree) {
			menuTreeEvents(tree).emit("nodeItemHover", { nodeId: this.#popup.nodeId, target });
		}
	};

	/** An item press or a canceled opening closes every open menu of the tree. */
	closeTree = <Reason extends typeof REASONS.itemPress | typeof REASONS.cancelOpen>(
		reason: Reason,
		event: PlatformEvent<T, Reason>,
	): void => {
		const details = () => createChangeEventDetails<typeof reason, {}, T>(reason, event);
		const tree = this.#popup.tree;
		if (tree) {
			menuTreeEvents(tree).emit("treeClose", { details });
		} else {
			this.#popup.setOpen(false, details());
		}
	};

	/**
	 * The trigger that owns the menu forwarded its menubar (`null` for none, `undefined` when it
	 * doesn't say): a menu that is neither a submenu nor a context menu's follows it.
	 */
	forward = (menubar: MenubarView<T> | null | undefined): void => {
		const root = this.#deps.rootParent;
		const rootMenubar = root.type === "menubar" ? root.menubar : null;
		if (menubar === undefined || menubar === rootMenubar) {
			// Keeps the Root's parent object, so readers comparing it see no change.
			this.#forwardedParent = null;
		} else {
			this.#forwardedParent = menubar ? { type: "menubar", menubar } : { type: undefined };
		}
	};

	/** The menu opened or closed: a pending close by a sibling's hover is dropped on a close. */
	openChanged = (open: boolean): void => {
		if (!open) {
			this.#stayOpen();
		}
	};

	/** Drops a pending close by a sibling's hover. */
	#stayOpen(): void {
		this.#branchClose.clear();
		this.#closesLater = false;
	}

	// A close no native event of the reason carries: a sibling or the parent opening or closing.
	#closeFromTree(reason: MenuRootChangeEventReason): void {
		// A generic `T` hides that the platform's event for the reason is its event for `none`.
		const event = this.#deps.changeEvent() as PlatformEvent<T, typeof reason>;
		this.#popup.setOpen(false, createChangeEventDetails<typeof reason, {}, T>(reason, event));
	}

	// The tree's events for this menu: a sibling opening closes it, a closing parent closes it, a
	// child opening stops hovering from closing it, an item hovered elsewhere in the parent closes
	// it, and a tree close closes it.
	#listen(tree: PopupTree<T>): () => void {
		const popup = this.#popup;
		const events = menuTreeEvents(tree);
		const offOpen = events.on("nodeOpenChange", (details: MenuNodeOpenChangeDetails) => {
			const ownParent = this.location.parentNodeId;
			if (details.open) {
				if (details.parentNodeId === popup.nodeId) {
					this.#deps.childOpened();
				}
				if (
					details.nodeId !== popup.nodeId &&
					details.parentNodeId === ownParent &&
					(popup.open || popup.heardOpen)
				) {
					this.#closeFromTree(REASONS.siblingOpen);
				}
			} else if (ownParent !== null && details.nodeId === ownParent) {
				this.#closeFromTree(menuParentCloseReason(details.reason));
			}
		});
		const offHover = events.on("nodeItemHover", ({ nodeId: hoveredIn, target }) => {
			if (!popup.open || hoveredIn !== this.location.parentNodeId) {
				return;
			}
			const trigger = popup.activeTriggerElement;
			if (target && trigger && trigger !== target) {
				const delay = this.#deps.closeDelay();
				if (delay <= 0) {
					this.#closeFromTree(REASONS.siblingOpen);
				} else if (!this.#branchClose.isStarted()) {
					this.#closesLater = true;
					this.#branchClose.start(delay, () => {
						this.#closesLater = false;
						this.#closeFromTree(REASONS.siblingOpen);
					});
				}
			} else {
				// The pointer came back to the submenu's trigger.
				this.#stayOpen();
			}
		});
		const offClose = events.on("treeClose", (close) => popup.setOpen(false, close.details()));
		return () => {
			offOpen();
			offHover();
			offClose();
		};
	}

	// 5. Lifetime
	/** Follows the tree and its events. Called once by the menu's `connect()`. */
	connect(): void {
		const popup = this.#popup;
		this.#ownPressGesture?.connect();
		// The node follows its trigger's tree, or the parent menu's.
		watch.pre(
			() => this.location,
			({ tree, parentNodeId }) => popup.moveNode(tree, parentNodeId),
		);
		// While joined, the other menus of the tree hear of this menu's open changes, and of its open
		// state as it joins: a menu opens before its Positioner mounts and joins.
		watch.pre(
			[() => popup.open, () => this.#joined],
			([open, joined]) => {
				const tree = popup.tree;
				if (!tree || !joined) {
					return;
				}
				menuTreeEvents(tree).emit("nodeOpenChange", {
					open,
					reason: popup.openChangeReason,
					nodeId: popup.nodeId,
					parentNodeId: this.location.parentNodeId,
				});
			},
			{ lazy: true },
		);
		// While joined, the menu follows the tree's events.
		$effect(() => {
			const tree = popup.tree;
			if (tree && this.#joined) {
				return untrack(() => this.#listen(tree));
			}
		});
		// A menubar hears of its menu's open changes, also when a trigger moves the open menu into
		// or out of it; only an open menu's close counts.
		const member = this.#deps.member;
		watch([() => popup.open, () => this.#menubar], ([open, menubar], [wasOpen, previous]) => {
			const reason = popup.openChangeReason;
			if (previous && previous !== menubar && wasOpen) {
				previous.menuOpenChanged(member, false, reason);
			}
			if (menubar && (open !== wasOpen || menubar !== previous) && (open || wasOpen)) {
				menubar.menuOpenChanged(member, open, reason);
			}
		});
		// A menu that unmounts leaves its menubar; a pending close never outlives it.
		$effect(() => () => {
			untrack(() => this.#menubar)?.forget(member);
			this.#branchClose.clear();
		});
	}
}
