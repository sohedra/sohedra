// MenuStore's node in the popup tree (the tree its active trigger sits in, a submenu following its
// parent's, `nodeOpenChange` while mounted), and a submenu and its parent: the close key, the key
// relay, a sibling's hover closing it, and the instant type it opened with for its first reveal.

import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import {
	type MenuFilterProviderView,
	type MenuStore,
	menuTreeEvents,
} from "../../../src/components/menu/index.js";
import { CollectionItem } from "../../../src/foundation/collection/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";
import { itemFacts } from "../../kit/kit-list.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const KEY = { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, composing: false };

/** A platform whose elements are in document order by `order`. */
function orderedPlatform() {
	const order: object[] = [];
	const platform = createFakePlatform({
		locale: { collator: intlLocale.collator },
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
	});
	return { platform, order };
}

/** Registers an item named `name` after `store`'s others. */
function addItem(store: MenuStore<unknown, PlatformTypes>, order: object[], name: string) {
	const item = new CollectionItem(() => ({ metadata: null }), { collection: store.collection });
	const el = element(name);
	order.push(el);
	onTestFinished(item.register(el, () => itemFacts({ label: name })));
	return el;
}

/** A provider over `$state` props and query. */
function provider(): MenuFilterProviderView<PlatformTypes> {
	const state = $state({ value: undefined as string | undefined });
	const props = $state({
		defaultValue: undefined,
		onValueChange: vi.fn(),
		filter: undefined,
		autoHighlight: undefined,
		locale: "en-US",
	});
	return {
		props: () => props,
		value: bound(
			() => state.value,
			(next) => (state.value = next),
		),
	};
}

const nodeIn = (tree: PopupTree, id: string) => tree.nodes.find((node) => node.id === id);

/**
 * A trigger registered as Menu.Trigger registers it, rendered in `tree` under `parentNodeId`
 * (`tree: null` for a trigger outside any popup), then made the active trigger by a press, which
 * it forwards its data to.
 */
function openFrom(
	store: MenuStore<unknown, PlatformTypes>,
	id: string,
	location: { tree: PopupTree | null; parentNodeId: string | null },
) {
	const trigger = element(id);
	const data = {
		payload: undefined,
		disabled: false,
		openOnHover: false,
		delay: 100,
		closeDelay: 0,
		treeLocation: location,
	};
	onTestFinished(store.popup.registerTrigger(id, trigger, data));
	store.popup.setOpen(
		true,
		createChangeEventDetails(REASONS.triggerPress, event("mousedown"), trigger),
	);
	// The trigger forwards its data once it owns the mounted menu, as Menu.Trigger's effect does.
	store.popup.forwardTriggerData(id, trigger, data);
	flushSync();
	return trigger;
}

/** Closes the menu and ends its exit, which forgets the active trigger. */
function closeAndUnmount(store: MenuStore<unknown, PlatformTypes>) {
	store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
	flushSync();
	store.popup.unmount();
	flushSync();
}

describe("MenuStore", () => {
	describe("a submenu's close key on its parent's axis", () => {
		function setup(filterable: boolean) {
			const { platform, order } = orderedPlatform();
			const parent = createMenu(
				{ defaultOpen: true, orientation: "horizontal" },
				{ platform, filter: filterable ? provider() : undefined },
			);
			const first = addItem(parent.store, order, "first");
			const trigger = addItem(parent.store, order, "trigger");
			addItem(parent.store, order, "last");
			const submenu = createMenu(
				{},
				{ platform, parent: { type: "menu", store: parent.store }, parentNodeId: "parent" },
			);
			submenu.store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.listNavigation, event("keydown"), trigger),
			);
			flushSync();
			const result = submenu.store.listNavigation.popupKeyDown(
				{ ...KEY, key: "ArrowLeft" },
				{ element: element("submenu popup"), onPopupFocusElement: true, targetInPopup: true },
				event("keydown"),
			);
			flushSync();
			return { parent, submenu, first, result };
		}

		it("closes it and moves a plain parent's highlight on, to focus there", () => {
			const { parent, submenu, first, result } = setup(false);
			expect(submenu.store.popup.open).toBe(false);
			expect(parent.store.activeIndex).toBe(0);
			expect(result).toEqual({ stop: true, focus: { item: first } });
		});

		it("moves a filterable parent's highlight on, and focus returns to its input", () => {
			const { parent, submenu, result } = setup(true);
			expect(submenu.store.popup.open).toBe(false);
			expect(parent.store.activeIndex).toBe(0);
			expect(result).not.toEqual(expect.objectContaining({ focus: { item: expect.anything() } }));
		});
	});

	describe("the keys a submenu leaves", () => {
		it("hands a submenu's left keys to its parent's relay", () => {
			const relay = vi.fn();
			const parent = createMenu({ defaultOpen: true });
			const submenu = createMenu({}, { parent: { type: "menu", store: parent.store } });
			expect(submenu.store.keyRelay).toBe(undefined);
			const trigger = element("menubar-trigger");
			onTestFinished(
				parent.store.popup.registerTrigger("t", trigger, {
					payload: undefined,
					disabled: false,
					openOnHover: false,
					delay: 100,
					closeDelay: 0,
					treeLocation: { tree: null, parentNodeId: null },
					keyRelay: relay,
				}),
			);
			parent.store.popup.forwardTriggerData("t", trigger, {
				payload: undefined,
				disabled: false,
				openOnHover: false,
				delay: 100,
				closeDelay: 0,
				treeLocation: { tree: null, parentNodeId: null },
				keyRelay: relay,
			});
			flushSync();
			expect(submenu.store.keyRelay).toBe(relay);
		});
	});

	describe("a hover in the parent", () => {
		it("closes a submenu another item's hover leaves behind, after its close delay", () => {
			const { platform, order } = orderedPlatform();
			const parent = createMenu({ defaultOpen: true }, { platform });
			const trigger = addItem(parent.store, order, "trigger");
			const other = addItem(parent.store, order, "other");
			const submenu = createMenu(
				{},
				{ platform, parent: { type: "menu", store: parent.store }, parentNodeId: "parent" },
			);
			onTestFinished(parent.store.joinPopupTree("parent"));
			onTestFinished(submenu.store.joinPopupTree("submenu"));
			const data = {
				payload: undefined,
				disabled: false,
				openOnHover: true,
				delay: 0,
				closeDelay: 50,
				treeLocation: { tree: parent.tree, parentNodeId: "parent" },
			};
			onTestFinished(submenu.store.popup.registerTrigger("sub", trigger, data));
			submenu.store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerHover, event("mousemove"), trigger),
			);
			submenu.store.popup.forwardTriggerData("sub", trigger, data);
			flushSync();
			expect(submenu.store.popup.open).toBe(true);

			// Back on its own trigger before the delay ran out: it stays.
			expect(submenu.store.popup.closeOnFocusOut).toBe(true);
			parent.store.itemHovered(other);
			platform.scheduler.advance(20);
			// The other item takes the focus along, which doesn't close it earlier.
			expect(submenu.store.popup.closeOnFocusOut).toBe(false);
			parent.store.itemHovered(trigger);
			platform.scheduler.advance(50);
			flushSync();
			expect(submenu.store.popup.open).toBe(true);
			expect(submenu.store.popup.closeOnFocusOut).toBe(true);

			const changed = vi.fn();
			submenu.props.onOpenChange = changed;
			parent.store.itemHovered(other);
			platform.scheduler.advance(49);
			expect(submenu.store.popup.open).toBe(true);
			platform.scheduler.advance(1);
			flushSync();
			expect(submenu.store.popup.open).toBe(false);
			expect(changed).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.siblingOpen }),
			);
		});
	});

	describe("a submenu open with its parent", () => {
		it("keeps the parent's instant type until its first reveal settles", () => {
			const { platform } = orderedPlatform();
			const parent = createMenu({}, { platform });
			// A keyboard click opens it without its transitions (`click`).
			parent.store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerPress, event("click"), element("trigger")),
				{ keyboardClick: true },
			);
			flushSync();
			expect(parent.store.popup.transitionStatus).toBe("starting");
			const parentInstant = parent.store.instant;

			const submenu = createMenu(
				{ defaultOpen: true },
				{ platform, parent: { type: "menu", store: parent.store }, parentNodeId: "parent" },
			);
			expect(parentInstant).not.toBe(undefined);
			expect(submenu.store.popup.storedInstantType).toBe(parentInstant);

			platform.scheduler.runFrames();
			flushSync();
			platform.scheduler.runFrames();
			flushSync();
			platform.scheduler.runFrames();
			flushSync();
			expect(submenu.store.popup.storedInstantType).toBe(undefined);
		});

		it("drops the inherited instant type when it closes first", () => {
			const { platform } = orderedPlatform();
			const parent = createMenu({}, { platform });
			// A keyboard click opens it without its transitions (`click`).
			parent.store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerPress, event("click"), element("trigger")),
				{ keyboardClick: true },
			);
			flushSync();
			const submenu = createMenu(
				{ defaultOpen: true },
				{ platform, parent: { type: "menu", store: parent.store }, parentNodeId: "parent" },
			);
			expect(submenu.store.popup.storedInstantType).not.toBe(undefined);
			submenu.store.popup.setOpen(
				false,
				createChangeEventDetails(REASONS.escapeKey, event("keydown")),
			);
			flushSync();
			expect(submenu.store.popup.storedInstantType).not.toBe(parent.store.instant);
		});
	});
});

describe("MenuStore in the popup tree", () => {
	describe("the tree node", () => {
		it("registers one node in the menu's own tree, under the node the Root renders in", () => {
			const { store, tree } = createMenu({}, { parentNodeId: "outer" });
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();

			expect(nodeIn(tree, "menu")?.parentId).toBe("outer");
		});

		it("moves the same node to the active trigger's tree and back when the trigger is gone", () => {
			const { store, tree } = createMenu();
			const popoverTree = new PopupTree();
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();
			const node = nodeIn(tree, "menu");
			expect(node).not.toBe(undefined);

			openFrom(store, "t", { tree: popoverTree, parentNodeId: "popover" });
			expect(nodeIn(popoverTree, "menu")).toBe(node);
			expect(node?.parentId).toBe("popover");
			expect(nodeIn(tree, "menu")).toBe(undefined);

			closeAndUnmount(store);
			expect(nodeIn(tree, "menu")).toBe(node);
			expect(node?.parentId).toBe(null);
			expect(nodeIn(popoverTree, "menu")).toBe(undefined);
		});

		it("keeps the trigger's missing parent instead of the Root's", () => {
			const { store } = createMenu({}, { parentNodeId: "outer" });
			const triggerTree = new PopupTree();
			openFrom(store, "t", { tree: triggerTree, parentNodeId: null });
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();

			expect(nodeIn(triggerTree, "menu")?.parentId).toBe(null);
		});

		it("stays in its own tree while the active trigger sits outside any tree", () => {
			const { store, tree } = createMenu();
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();
			const node = nodeIn(tree, "menu");

			openFrom(store, "t", { tree: null, parentNodeId: null });

			expect(nodeIn(tree, "menu")).toBe(node);
		});

		it("updates the parent in place when the active trigger moves within the same tree", () => {
			const { store } = createMenu();
			const popoverTree = new PopupTree();
			openFrom(store, "t1", { tree: popoverTree, parentNodeId: "popover-1" });
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();
			const node = nodeIn(popoverTree, "menu");
			expect(node?.parentId).toBe("popover-1");

			openFrom(store, "t2", { tree: popoverTree, parentNodeId: "popover-2" });

			expect(nodeIn(popoverTree, "menu")).toBe(node);
			expect(node?.parentId).toBe("popover-2");
			expect(popoverTree.children("popover-1", { includeClosed: true })).toEqual([]);
		});

		it("places a submenu in its parent menu's tree and follows that tree", () => {
			const parent = createMenu();
			const { store } = createMenu(
				{},
				{
					parent: { type: "menu", store: parent.store },
					parentNodeId: "parent-menu",
				},
			);
			onTestFinished(store.joinPopupTree("submenu"));
			flushSync();
			expect(nodeIn(parent.tree, "submenu")?.parentId).toBe("parent-menu");

			const popoverTree = new PopupTree();
			openFrom(parent.store, "t", {
				tree: popoverTree,
				parentNodeId: "popover",
			});

			expect(nodeIn(popoverTree, "submenu")?.parentId).toBe("parent-menu");
			expect(nodeIn(parent.tree, "submenu")).toBe(undefined);
		});

		it("removes the node and stops following once unregistered", () => {
			const { store, tree } = createMenu();
			const popoverTree = new PopupTree();
			const leave = store.joinPopupTree("menu");
			flushSync();
			expect(nodeIn(tree, "menu")).not.toBe(undefined);

			leave();
			openFrom(store, "t", { tree: popoverTree, parentNodeId: "popover" });

			expect(nodeIn(tree, "menu")).toBe(undefined);
			expect(nodeIn(popoverTree, "menu")).toBe(undefined);
		});
	});

	describe("nodeOpenChange across popup families", () => {
		/** Logs the menu events of `tree`, with whether `store`'s popup is mounted at each. */
		function logMenuEvents(tree: PopupTree, store: MenuStore<unknown, PlatformTypes>) {
			const log: string[] = [];
			const events = menuTreeEvents(tree);
			const handle = (details: { open: boolean; parentNodeId?: string | null }) => {
				log.push(
					`open=${details.open} parent=${details.parentNodeId ?? "none"} mounted=${store.popup.mounted}`,
				);
			};
			events.on("nodeOpenChange", handle);
			onTestFinished(() => events.off("nodeOpenChange", handle));
			return log;
		}

		it("fires while the popup is mounted for a menu nested in a popover", () => {
			const popoverTree = new PopupTree();
			const { store } = createMenu({}, { tree: popoverTree, parentNodeId: "popover" });
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();
			const log = logMenuEvents(popoverTree, store);

			openFrom(store, "t", { tree: popoverTree, parentNodeId: "popover" });
			log.push("menu opened");
			store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
			flushSync();
			store.popup.unmount();
			flushSync();
			log.push("menu closed");

			expect(log).toEqual([
				"open=true parent=popover mounted=true",
				"menu opened",
				"open=false parent=popover mounted=true",
				"menu closed",
			]);
		});

		it("fires while the popup is mounted for a menu with a popover nested in it", () => {
			const { store, tree } = createMenu();
			onTestFinished(store.joinPopupTree("menu"));
			flushSync();
			const log = logMenuEvents(tree, store);

			openFrom(store, "t", { tree: null, parentNodeId: null });
			log.push("menu opened");
			const popover = createPopover({}, { tree });
			popover.store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerPress, event("mousedown"), element("popover-t")),
			);
			flushSync();
			log.push("popover opened");
			popover.store.popup.setOpen(
				false,
				createChangeEventDetails(REASONS.escapeKey, event("keydown")),
			);
			flushSync();
			popover.store.popup.unmount();
			flushSync();
			log.push(`popover closed, menu open=${store.popup.open}`);
			store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
			flushSync();
			store.popup.unmount();
			flushSync();
			log.push("menu closed");

			// Escape on the nested popover closes only the popover, and the menu emits nothing for it.
			expect(log).toEqual([
				"open=true parent=none mounted=true",
				"menu opened",
				"popover opened",
				"popover closed, menu open=true",
				"open=false parent=none mounted=true",
				"menu closed",
			]);
		});
	});
});
