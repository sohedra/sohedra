// MenuStore with a submenu open: which of the two an Escape closes, from the submenu, from its
// trigger in the parent and from the page, with `closeParentOnEsc`, and when both open in one update.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createMenu, type MenuProps } from "../../kit/kit-menu.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

type Menu = ReturnType<typeof createMenu>["store"];

/** A menu and a submenu in its tree, each node joined as its Positioner joins it. */
function setup(rootProps: Partial<MenuProps> = {}, submenuProps: Partial<MenuProps> = {}) {
	const root = createMenu(rootProps);
	onTestFinished(root.store.joinPopupTree("menu"));
	const submenu = createMenu(submenuProps, {
		parent: { type: "menu", store: root.store },
		parentNodeId: "menu",
	});
	onTestFinished(submenu.store.joinPopupTree("submenu"));
	flushSync();
	return { root, submenu };
}

function open(menu: Menu) {
	menu.popup.setOpen(true, createChangeEventDetails(REASONS.triggerPress, event("mousedown")));
}

/** An Escape on its way to the page: each menu's listener claims it before any answers. */
function claim(...menus: Menu[]) {
	const key = event("keydown") as never;
	for (const menu of menus) {
		menu.popup.dismiss.claimEscape(key);
	}
	return key;
}

describe("Escape with a submenu open", () => {
	it("does not close the parent menu when the Escape key is pressed by default", () => {
		const { root, submenu } = setup({ defaultOpen: true });
		open(submenu.store);
		flushSync();
		const key = claim(root.store, submenu.store);

		// The submenu's own listener answers and keeps the key from the page.
		expect(submenu.store.popup.dismiss.escape(key)).toMatchObject({ stopPropagation: true });
		flushSync();

		expect(submenu.store.popup.open).toBe(false);
		expect(root.store.popup.open).toBe(true);
	});

	it("closes the parent menu when the Escape key is pressed  if `closeParentOnEsc=true`", () => {
		const { root, submenu } = setup({ defaultOpen: true }, { closeParentOnEsc: true });
		open(submenu.store);
		flushSync();
		const key = claim(root.store, submenu.store);

		expect(submenu.store.popup.dismiss.escape(key)).toMatchObject({ stopPropagation: false });
		root.store.popup.dismiss.pageEscape(key);
		flushSync();

		expect(submenu.store.popup.open).toBe(false);
		expect(root.store.popup.open).toBe(false);
	});

	it("doesn't close the parent menu on Escape while focus is outside the menus", () => {
		const { root, submenu } = setup({ defaultOpen: true });
		open(submenu.store);
		flushSync();
		const key = claim(root.store, submenu.store);

		root.store.popup.dismiss.pageEscape(key);
		submenu.store.popup.dismiss.pageEscape(key);
		flushSync();

		expect(submenu.store.popup.open).toBe(false);
		expect(root.store.popup.open).toBe(true);
	});

	it("closes only a hover-opened submenu on Escape while focus stays on its trigger", () => {
		const { root, submenu } = setup({ defaultOpen: true });
		submenu.store.popup.setOpen(
			true,
			createChangeEventDetails(REASONS.triggerHover, event("mouseenter")),
		);
		flushSync();
		const key = claim(root.store, submenu.store);

		// The trigger is in the parent's popup: the parent leaves the key to its open submenu.
		expect(root.store.popup.dismiss.escape(key)).toBe(null);
		submenu.store.popup.dismiss.pageEscape(key);
		flushSync();

		expect(submenu.store.popup.open).toBe(false);
		expect(root.store.popup.open).toBe(true);
	});

	describe("when a submenu opens in the same update as its root", () => {
		it("requests the submenu's dismissal on Escape from the body", () => {
			const onOpenChange = vi.fn();
			const { root, submenu } = setup({}, { onOpenChange });
			open(root.store);
			open(submenu.store);
			flushSync();
			const key = claim(root.store, submenu.store);

			root.store.popup.dismiss.pageEscape(key);
			submenu.store.popup.dismiss.pageEscape(key);

			expect(onOpenChange).toHaveBeenCalledTimes(2);
			expect(onOpenChange.mock.calls[1][0]).toBe(false);
			expect(onOpenChange.mock.calls[1][1].reason).toBe(REASONS.escapeKey);
		});

		it("closes the submenu on Escape from the body when the root cancels its dismissal", () => {
			const { root, submenu } = setup({
				onOpenChange: (open, details) => {
					if (!open && details.reason === REASONS.escapeKey) {
						details.cancel();
					}
				},
			});
			open(root.store);
			open(submenu.store);
			flushSync();
			const key = claim(root.store, submenu.store);

			root.store.popup.dismiss.pageEscape(key);
			submenu.store.popup.dismiss.pageEscape(key);
			flushSync();

			expect(submenu.store.popup.open).toBe(false);
			expect(root.store.popup.open).toBe(true);
		});
	});
});
