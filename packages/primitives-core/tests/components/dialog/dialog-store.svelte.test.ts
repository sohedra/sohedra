// DialogStore: what `modal` and the variant turn on, which outside presses dismiss, a trigger
// press, a Close press, which Backdrop renders, the trigger a close carries, the count of open
// dialogs nested in it, and the handle.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createAlertDialogHandle } from "../../../src/components/alert-dialog/index.js";
import { createDialogHandle } from "../../../src/components/dialog/index.js";
import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { HANDLE_ATTACH, HANDLE_STORE } from "../../../src/foundation/popup/index.js";
import { createDialog, type DialogOptions, type DialogProps } from "../../kit/kit-dialog.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** The store as Dialog.Root builds it, connected. */
function setup(initial: Partial<DialogProps> = {}, options: DialogOptions = {}) {
	return createDialog(initial, options);
}

const press = (trigger?: Element) =>
	createChangeEventDetails(REASONS.triggerPress, event() as MouseEvent, trigger);
const escape = () => createChangeEventDetails(REASONS.escapeKey, event("keydown") as KeyboardEvent);

const PRIMARY = { primary: true, hasBackdrop: false, onOwnBackdrop: false };

describe("DialogStore", () => {
	it("is modal by default, with focus trapped, scroll locked and the internal backdrop", () => {
		const { store } = setup({ defaultOpen: true });
		expect(store.modal).toBe(true);
		expect(store.role).toBe("dialog");
		expect(store.popup.focusManagerModal).toBe(true);
		expect(store.scrollLockEnabled).toBe(true);
		expect(store.internalBackdropMounted).toBe(true);
		expect(store.popup.closeOnFocusOut).toBe(true);
	});

	it("traps focus without locking scroll or blocking the page for modal='trap-focus'", () => {
		const { store } = setup({ defaultOpen: true, modal: "trap-focus" });
		expect(store.popup.focusManagerModal).toBe(true);
		expect(store.scrollLockEnabled).toBe(false);
		expect(store.internalBackdropMounted).toBe(false);
	});

	it("neither traps focus nor locks scroll when modal={false}", () => {
		const { store } = setup({ defaultOpen: true, modal: false });
		expect(store.popup.focusManagerModal).toBe(false);
		expect(store.scrollLockEnabled).toBe(false);
		expect(store.internalBackdropMounted).toBe(false);
	});

	it("an alert dialog is always modal and never dismissed by a pointer", () => {
		const { store } = setup(
			{ defaultOpen: true, modal: false, disablePointerDismissal: false },
			{ variant: "alert-dialog" },
		);
		expect(store.role).toBe("alertdialog");
		expect(store.modal).toBe(true);
		expect(store.disablePointerDismissal).toBe(true);
		expect(store.popup.closeOnFocusOut).toBe(false);
		expect(store.dismissesOnOutsidePress(PRIMARY)).toBe(false);
	});

	it("focuses the popup first when a touch opened it, and always for a drawer", () => {
		const dialog = setup().store;
		const drawer = setup({}, { variant: "drawer" }).store;
		const popup = element("popup");
		dialog.popup.setPopupElement(popup);
		drawer.popup.setPopupElement(popup);
		expect(dialog.popup.resolveInitialFocus(undefined)).toBe(dialog.popup.defaultInitialFocus);
		expect(dialog.popup.defaultInitialFocus("touch")).toBe(popup);
		expect(dialog.popup.defaultInitialFocus("mouse")).toBe(true);
		expect(drawer.popup.defaultInitialFocus("mouse")).toBe(popup);
		expect(drawer.popup.defaultInitialFocus("keyboard")).toBe(popup);
	});

	it("is a node of the popup tree from its Root, under the id its Root gives", () => {
		const { store } = setup();
		expect(store.popup.nodeId).toBe("node");
		expect(store.popup.tree?.nodes.map((node) => node.id)).toEqual(["node"]);
	});

	it("has no Positioner, so its popup element stands in for one", () => {
		const dialog = setup().store;
		const drawer = setup({}, { variant: "drawer" }).store;
		const popup = element("popup");
		dialog.popup.setPopupElement(popup);
		drawer.popup.setPopupElement(popup);
		expect(dialog.popup.positionerElement).toBe(popup);
		expect(drawer.popup.positionerElement).toBe(popup);
	});

	describe("outside presses", () => {
		it("dismisses on a main-button press only", () => {
			const { store } = setup({ defaultOpen: true });
			expect(store.dismissesOnOutsidePress(PRIMARY)).toBe(true);
			expect(store.dismissesOnOutsidePress({ ...PRIMARY, primary: false })).toBe(false);
		});

		it("a modal with a backdrop dismisses only on its own backdrop", () => {
			const { store } = setup({ defaultOpen: true });
			expect(store.dismissesOnOutsidePress({ ...PRIMARY, hasBackdrop: true })).toBe(false);
			expect(
				store.dismissesOnOutsidePress({ ...PRIMARY, hasBackdrop: true, onOwnBackdrop: true }),
			).toBe(true);
		});

		it("a non-modal dialog dismisses on any outside press", () => {
			const { store } = setup({ defaultOpen: true, modal: false });
			expect(store.dismissesOnOutsidePress({ ...PRIMARY, hasBackdrop: true })).toBe(true);
		});

		it("doesn't dismiss while outside presses are suspended (a drawer's swipe area)", () => {
			const { store } = setup({ defaultOpen: true });
			store.suspendOutsidePress(true);
			expect(store.dismissesOnOutsidePress(PRIMARY)).toBe(false);
			store.suspendOutsidePress(false);
			expect(store.dismissesOnOutsidePress(PRIMARY)).toBe(true);
		});

		it("never dismisses with disablePointerDismissal", () => {
			const { store } = setup({ defaultOpen: true, disablePointerDismissal: true });
			expect(store.dismissesOnOutsidePress(PRIMARY)).toBe(false);
			expect(store.popup.closeOnFocusOut).toBe(false);
		});

		it("dismisses on the click with a backdrop; trap-focus dismisses on a mouse press start", () => {
			const withBackdrop = setup().store;
			withBackdrop.setBackdropElement(element("backdrop"));
			expect(withBackdrop.outsidePressEvent).toBe("intentional");
			expect(setup().store.outsidePressEvent).toEqual({
				mouse: "intentional",
				touch: "sloppy",
			});
			expect(setup({ modal: "trap-focus" }).store.outsidePressEvent).toEqual({
				mouse: "sloppy",
				touch: "sloppy",
			});
		});
	});

	describe("trigger presses", () => {
		it("opens when closed or pressed from another trigger, closes from the owning one", () => {
			const { store } = setup();
			expect(store.pressOpen(true)).toBe(true);
			const trigger = element("t");
			store.popup.triggers.add("t", trigger);
			store.popup.setOpen(true, press(trigger), { eventType: "click" });
			expect(store.pressOpen(true)).toBe(false);
			expect(store.pressOpen(false)).toBe(true);
		});

		it("disables the dialog", () => {
			const onOpenChange = vi.fn();
			const { store } = setup({ onOpenChange });
			const trigger = element("t");
			store.popup.triggers.add("t", trigger);
			const pressed = store.pressTrigger({ element: trigger, disabled: true }, press(trigger), {
				eventType: "click",
			});
			flushSync();
			expect(pressed).toBe(false);
			expect(store.popup.open).toBe(false);
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});

	it("does not request another close when clicked after the dialog has closed", () => {
		const onOpenChange = vi.fn();
		const { store } = setup({ defaultOpen: true, onOpenChange });
		const closePress = () => createChangeEventDetails(REASONS.closePress, event() as MouseEvent);
		expect(store.pressClose({ disabled: false }, closePress())).toBe(true);
		flushSync();
		expect(store.pressClose({ disabled: false }, closePress())).toBe(false);
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});

	it("refuses the press of a disabled Close", () => {
		const { store } = setup({ defaultOpen: true });
		const press = createChangeEventDetails(REASONS.closePress, event() as MouseEvent);
		expect(store.pressClose({ disabled: true }, press)).toBe(false);
		expect(store.popup.open).toBe(true);
	});

	describe("Backdrop", () => {
		it("always renders by default when not nested", () => {
			expect(setup().store.rendersBackdrop(false)).toBe(true);
		});

		it.each([
			{ title: "renders only the root backdrop by default", depth: 1 },
			{ title: "renders only the root backdrop with multiple nesting levels", depth: 3 },
		])("$title", ({ depth }) => {
			const stores = [setup().store];
			for (let i = 0; i < depth; i += 1) {
				stores.push(setup({}, { parent: stores[i] }).store);
			}
			expect(stores.map((store) => store.rendersBackdrop(false))).toEqual([
				true,
				...Array(depth).fill(false),
			]);
		});

		it("always renders when true", () => {
			const parent = setup();
			const child = setup({}, { parent: parent.store });
			expect(child.store.rendersBackdrop(true)).toBe(true);
		});
	});

	it("passes the active trigger to onOpenChange when a close has none", () => {
		const onOpenChange = vi.fn();
		const { store } = setup({ onOpenChange });
		const trigger = element("t");
		store.popup.triggers.add("t", trigger);
		store.popup.setOpen(true, press(trigger), { eventType: "click" });
		flushSync();
		store.popup.setOpen(false, escape());
		expect(onOpenChange).toHaveBeenLastCalledWith(
			false,
			expect.objectContaining({ trigger, reason: REASONS.escapeKey }),
		);
	});

	describe("nested dialogs", () => {
		it("counts the open dialogs nested in it, and only the innermost is topmost", () => {
			const parent = setup({ defaultOpen: true });
			const child = setup({}, { parent: parent.store });
			const grandchild = setup({}, { parent: child.store });
			expect(parent.store.isTopmost).toBe(true);
			expect(child.store.nestedInDialog).toBe(true);
			expect(parent.store.nestedInDialog).toBe(false);

			child.store.popup.setOpen(true, press(), { eventType: "click" });
			flushSync();
			expect(parent.store.nestedOpenDialogCount).toBe(1);
			expect(parent.store.isTopmost).toBe(false);
			expect(child.store.isTopmost).toBe(true);

			grandchild.store.popup.setOpen(true, press(), { eventType: "click" });
			flushSync();
			expect(child.store.nestedOpenDialogCount).toBe(1);
			expect(parent.store.nestedOpenDialogCount).toBe(2);

			grandchild.store.popup.setOpen(false, escape());
			flushSync();
			expect(child.store.nestedOpenDialogCount).toBe(0);
			expect(parent.store.nestedOpenDialogCount).toBe(1);

			child.store.popup.setOpen(false, escape());
			flushSync();
			expect(parent.store.nestedOpenDialogCount).toBe(0);
			expect(parent.store.isTopmost).toBe(true);
		});

		it("keeps its nested dialogs while closing and forgets them once it unmounts", () => {
			const parent = setup({ defaultOpen: true });
			const session = parent.store.nestedSession;
			parent.store.registerNested({
				openDialogs: () => 2,
				openDrawers: () => 0,
				session: () => session,
			});
			parent.store.popup.setOpen(false, escape());
			flushSync();
			expect(parent.store.popup.mounted).toBe(true);
			expect(parent.store.nestedOpenDialogCount).toBe(2);
			parent.store.popup.unmount();
			flushSync();
			expect(parent.store.popup.mounted).toBe(false);
			expect(parent.store.nestedOpenDialogCount).toBe(0);
		});

		it("counts the drawers among its open nested dialogs (nestedOpenDrawerCount)", () => {
			const parent = setup({ defaultOpen: true });
			const drawer = setup({}, { parent: parent.store, variant: "drawer" });
			const dialog = setup({}, { parent: drawer.store });

			drawer.store.popup.setOpen(true, press(), { eventType: "click" });
			flushSync();
			expect(parent.store.nestedOpenDialogCount).toBe(1);
			expect(parent.store.nestedOpenDrawerCount).toBe(1);

			// A plain dialog inside the drawer counts as a dialog, not a drawer.
			dialog.store.popup.setOpen(true, press(), { eventType: "click" });
			flushSync();
			expect(drawer.store.nestedOpenDialogCount).toBe(1);
			expect(drawer.store.nestedOpenDrawerCount).toBe(0);
			expect(parent.store.nestedOpenDialogCount).toBe(2);
			expect(parent.store.nestedOpenDrawerCount).toBe(1);

			drawer.store.popup.setOpen(false, escape());
			flushSync();
			expect(parent.store.nestedOpenDialogCount).toBe(0);
			expect(parent.store.nestedOpenDrawerCount).toBe(0);
		});

		it("ignores nested dialogs that open while it is closed and unmounted", () => {
			const parent = setup();
			const session = parent.store.nestedSession;
			parent.store.registerNested({
				openDialogs: () => 1,
				openDrawers: () => 0,
				session: () => session,
			});
			expect(parent.store.nestedOpenDialogCount).toBe(0);
		});
	});

	describe("handle", () => {
		it("opens with a payload and no trigger, and doesn't claim a lone trigger", () => {
			const { store } = setup();
			store.popup.triggers.add("t", element("t"));
			store.openWithPayload({ id: 1 }, event("imperative-action"));
			flushSync();
			expect(store.popup.open).toBe(true);
			expect(store.popup.payload).toEqual({ id: 1 });
			expect(store.popup.activeTriggerId).toBe(null);
			expect(store.popup.openChangeReason).toBe(REASONS.imperativeAction);
		});

		it("is inert while no Root is attached", () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const handle = createDialogHandle<{ id: number }>();
			expect(handle.isOpen).toBe(false);
			handle.openWithPayload({ id: 1 });
			handle.open(null);
			handle.close();
			expect(handle.isOpen).toBe(false);
			expect(warn).toHaveBeenCalledTimes(3);
			warn.mockRestore();
		});

		it("holds the store while its Root is connected", () => {
			const handle = createDialogHandle();
			const { store } = setup({ handle });
			expect(handle[HANDLE_STORE]).toBe(store);
		});

		it("drives an attached store", () => {
			const { store, scheduler } = setup();
			const handle = createDialogHandle();
			const detach = handle[HANDLE_ATTACH](store, scheduler);
			handle.open(null);
			flushSync();
			expect(handle.isOpen).toBe(true);
			handle.close();
			flushSync();
			expect(handle.isOpen).toBe(false);
			detach();
		});

		it("an alert dialog handle is a dialog handle", () => {
			expect(createAlertDialogHandle().isOpen).toBe(false);
		});
	});
});
