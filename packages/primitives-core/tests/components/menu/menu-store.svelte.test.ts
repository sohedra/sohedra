// MenuStore: the event an opening keeps, a context menu's outside-press grace, what unmounting and
// a reasonless close forget, a declined keyboard opening, its modality and backdrop, and the part a
// trigger's aria-controls names.

import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import { ContextMenuStore } from "../../../src/components/context-menu/index.js";
import { CollectionItem } from "../../../src/foundation/collection/index.js";
import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createMenu, createOrderedMenu } from "../../kit/kit-menu.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

describe("MenuStore", () => {
	describe("openEvent", () => {
		it("keeps the event of a click open when a hover open follows", () => {
			const { store } = createMenu();
			const mousedown = event("mousedown");
			store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, mousedown));
			flushSync();
			expect(store.popup.openEvent).toBe(mousedown);

			store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerHover, event("mouseenter")),
			);
			flushSync();

			expect(store.popup.openEvent).toBe(mousedown);
		});

		it("clears the event when the menu closes", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event("mousedown")));
			flushSync();
			store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
			flushSync();

			expect(store.popup.openEvent).toBe(undefined);
		});
	});

	it("knows the context menu that it is or is a submenu of", () => {
		const contextMenu = new ContextMenuStore();
		const own = createMenu({}, { parent: { type: "context-menu", contextMenu } }).store;
		const submenu = createMenu({}, { parent: { type: "menu", store: own } }).store;
		const ordinary = createMenu().store;
		expect(own.contextMenu).toBe(contextMenu);
		expect(submenu.contextMenu).toBe(contextMenu);
		expect(ordinary.contextMenu).toBeNull();
	});

	describe("a highlight whose item moves", () => {
		function openWithItems() {
			const { store, order, register } = createOrderedMenu({ defaultOpen: true });
			const entries = ["a", "b", "c"].map(() => {
				return new CollectionItem(() => ({ metadata: undefined, index: undefined }), {
					collection: store.collection,
				});
			});
			const [a, b, c] = entries.map((entry, index) => register(entry, "abc"[index]!));
			const reorder = (...elements: object[]) => {
				order.splice(0, order.length, ...elements);
				store.collection.invalidate();
				flushSync();
			};
			return { store, reorder, a: a!, b: b!, c: c! };
		}

		it("goes with it, also twice in a row", () => {
			const { store, reorder, a, b, c } = openWithItems();
			store.highlight(1, "keyboard");
			flushSync();
			reorder(a, c, b);
			expect(store.activeIndex).toBe(2);
			reorder(b, a, c);
			expect(store.activeIndex).toBe(0);
		});
	});

	describe("outside presses", () => {
		it("always allows outside presses outside a context menu", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event("mousedown")));
			flushSync();

			expect(store.outsidePressAllowed).toBe(true);
		});

		it("ignores outside presses for a moment after a context menu opens, unless a right click opened it", () => {
			const contextMenu = new ContextMenuStore();
			const { store, scheduler } = createMenu(
				{},
				{ parent: { type: "context-menu", contextMenu } },
			);
			// A long press (no right click) opens it.
			contextMenu.openAt({ x: 0, y: 0 }, true);
			store.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event("touchend")));
			flushSync();
			expect(store.outsidePressAllowed).toBe(false);
			scheduler.advance(500);
			expect(store.outsidePressAllowed).toBe(true);

			store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
			flushSync();
			expect(store.outsidePressAllowed).toBe(false);

			// A right click opens it: outside presses close it at once.
			contextMenu.openAt({ x: 0, y: 0 }, false);
			store.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.triggerPress, event("contextmenu")),
			);
			flushSync();
			expect(store.outsidePressAllowed).toBe(true);

			store.popup.setOpen(false, createChangeEventDetails(REASONS.escapeKey, event("keydown")));
			flushSync();
			expect(store.outsidePressAllowed).toBe(false);
		});
	});

	describe("open change requests", () => {
		it("forgets the pointer's movement once the menu unmounts after closing", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, createChangeEventDetails(REASONS.imperativeAction, event("none")));
			flushSync();
			store.pointerMoved(false);
			expect(store.allowMouseEnter).toBe(true);

			store.popup.setOpen(false, createChangeEventDetails(REASONS.imperativeAction, event("none")));
			flushSync();
			store.popup.unmount();
			flushSync();

			expect(store.allowMouseEnter).toBe(false);
		});

		it("marks a close without a reason as a dismissal", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, createChangeEventDetails(REASONS.imperativeAction, event("none")));
			flushSync();

			store.popup.setOpen(
				false,
				createChangeEventDetails(undefined as unknown as typeof REASONS.none, event("none")),
			);
			flushSync();

			expect(store.popup.open).toBe(false);
			expect(store.popup.storedInstantType).toBe("dismiss");
		});
	});
	describe("a keyboard opening", () => {
		it("forgets the keyboard once an opening the app declined leaves the menu closed", () => {
			const { store, scheduler } = createMenu({ open: false }, { appliesOpen: false });
			store.popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event("keydown")));
			flushSync();
			expect(store.popup.open).toBe(false);
			expect(store.keyboardOpen).toBe(true);

			scheduler.advance(0);
			expect(store.keyboardOpen).toBe(false);
		});

		it("doesn't take a close with a key that the app declined for one", () => {
			const { store } = createMenu({ open: true }, { appliesOpen: false });
			store.popup.setOpen(
				false,
				createChangeEventDetails(REASONS.listNavigation, event("keydown")),
			);
			flushSync();
			expect([store.popup.open, store.keyboardOpen]).toEqual([true, false]);
		});

		it("keeps the keyboard of an opening the app applies", () => {
			const { store, scheduler } = createMenu({ open: false });
			store.popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event("keydown")));
			flushSync();
			scheduler.advance(0);
			expect(store.popup.open).toBe(true);
			expect(store.keyboardOpen).toBe(true);
		});
	});

	describe("modality", () => {
		const press = () => createChangeEventDetails(REASONS.triggerPress, event("mousedown"));
		const hover = () => createChangeEventDetails(REASONS.triggerHover, event("mouseenter"));

		it.each([
			{ title: "should render an internal backdrop when `true`", modal: true },
			{ title: "should not render an internal backdrop when `false`", modal: false },
		])("$title", ({ modal }) => {
			const { store } = createMenu({ modal });
			store.popup.setOpen(true, press());
			flushSync();
			expect(store.internalBackdropMounted).toBe(modal);
		});

		it("does not trap a hover-opened popup", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, hover());
			flushSync();
			expect(store.popupModal).toBe(false);
			expect(store.internalBackdropMounted).toBe(false);
		});

		it("treats hover-opened menus as modal after a click", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, hover());
			flushSync();
			store.popup.setOpen(true, press());
			flushSync();
			expect(store.popupModal).toBe(true);
			expect(store.internalBackdropMounted).toBe(true);
		});

		it("sets `pointer-events: none` style on backdrop if opened by hover", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, hover());
			flushSync();
			expect(store.backdropPassesPointer).toBe(true);
		});

		it("does not set `pointer-events: none` style on backdrop if opened by click", () => {
			const { store } = createMenu();
			store.popup.setOpen(true, press());
			flushSync();
			expect(store.backdropPassesPointer).toBe(false);
		});
	});

	describe("the part a trigger points at", () => {
		it("points aria-controls at a plain menu's list while there is one, else the popup", () => {
			const { store } = createMenu({ defaultOpen: true });
			const trigger = element("trigger");
			onTestFinished(
				store.popup.registerTrigger("t", trigger, {
					payload: undefined,
					disabled: false,
					openOnHover: false,
					delay: 100,
					closeDelay: 0,
					treeLocation: { tree: null, parentNodeId: null },
				}),
			);
			flushSync();
			const popupId = store.triggerPopupId("t");
			expect(popupId).not.toBe(undefined);

			store.setList(element("list"), "menu-list");
			expect(store.triggerPopupId("t")).toBe("menu-list");
			store.setList(null, "menu-list");
			expect(store.triggerPopupId("t")).toBe(popupId);
			expect(store.triggerPopupId("other")).toBe(undefined);
		});
	});
});
