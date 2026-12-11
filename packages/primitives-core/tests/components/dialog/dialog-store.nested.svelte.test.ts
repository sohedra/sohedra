// DialogStore with dialogs nested in it, which it counts while they are open and mounted, and
// nested in a popover, whose tree it joins: Escape closes only the dialog.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { createDialog, type DialogProps } from "../../kit/kit-dialog.svelte.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

type Dialog = ReturnType<typeof createDialog>["store"];

function open(dialog: Dialog) {
	dialog.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click"), { eventType: "click" });
	flushSync();
}

function close(dialog: Dialog) {
	dialog.popup.setOpen(
		false,
		createChangeEventDetails(REASONS.escapeKey, event("keydown") as KeyboardEvent),
	);
	flushSync();
}

describe("Dialog nested in a dialog", () => {
	it("decrements the count when an open nested dialog is unmounted", () => {
		const parent = createDialog({ defaultOpen: true });
		const child = createDialog({}, { parent: parent.store });
		open(child.store);
		expect(parent.store.nestedOpenDialogCount).toBe(1);

		child.disconnect();
		flushSync();
		expect(parent.store.nestedOpenDialogCount).toBe(0);
	});

	it("does not change the count when a closed nested dialog is unmounted", () => {
		const parent = createDialog({ defaultOpen: true });
		const child = createDialog({}, { parent: parent.store });

		child.disconnect();
		flushSync();
		expect(parent.store.nestedOpenDialogCount).toBe(0);
	});

	it("increments for nested alert dialog and decrements on close (cross-type)", () => {
		const parent = createDialog({ defaultOpen: true });
		const alert = createDialog({}, { parent: parent.store, variant: "alert-dialog" });

		open(alert.store);
		expect(parent.store.nestedOpenDialogCount).toBe(1);
		close(alert.store);
		expect(parent.store.nestedOpenDialogCount).toBe(0);
	});

	it("opens a handle-backed dialog as topmost over a dialog that opened while it was closed", () => {
		const help = createDialog();
		const section = createDialog({}, { parent: help.store });
		open(section.store);

		for (let i = 0; i < 2; i += 1) {
			open(help.store);
			expect(help.store.isTopmost).toBe(true);
			expect(help.store.nestedOpenDialogCount).toBe(0);
			close(help.store);
			help.store.popup.unmount();
			flushSync();
			expect(section.store.popup.open).toBe(true);
		}
	});
});

describe("Dialog nested in a popover", () => {
	/** A popover with its node in the tree and a dialog rendered in its popup, both open. */
	function openBoth(dialogProps: Partial<DialogProps> = {}) {
		const tree = new PopupTree();
		const onPopoverOpenChange = vi.fn();
		const popover = createPopover({ onOpenChange: onPopoverOpenChange }, { tree });
		const popoverPopup = popover.store.popup;
		root(() => {
			// The node is in the tree while the Positioner is mounted.
			$effect(() => popoverPopup.joinPopupTree("popover", null));
		});
		const dialog = createDialog(dialogProps, { tree, nodeId: "dialog", parentNodeId: "popover" });
		popoverPopup.setOpen(true, changeDetails(REASONS.triggerPress, "click"), {
			eventType: "click",
		});
		flushSync();
		open(dialog.store);
		onPopoverOpenChange.mockClear();
		return { popover: popoverPopup, dialog: dialog.store, onPopoverOpenChange };
	}

	/** An Escape that reaches the page, which each popup's listener claims before any answers. */
	function pageEscape(...popups: Pick<Dialog["popup"], "dismiss">[]) {
		const key = {} as never;
		for (const popup of popups) {
			popup.dismiss.claimEscape(key);
		}
		for (const popup of popups) {
			popup.dismiss.pageEscape(key);
		}
		flushSync();
	}

	it("should not close the parent popover when Escape is pressed in the dialog", () => {
		const { popover, dialog } = openBoth();
		// The popover leaves Escape to the dialog open in its tree.
		expect(popover.dismiss.escape({} as never)).toBe(null);

		// The dialog's own listener answers first and keeps the key from the popover's.
		expect(dialog.popup.dismiss.escape({} as never)).toMatchObject({ stopPropagation: true });
		flushSync();

		expect(dialog.popup.open).toBe(false);
		expect(popover.open).toBe(true);
	});

	it("keeps the popover open when an Escape on the page closes the dialog after a backdrop press", () => {
		const { popover, dialog, onPopoverOpenChange } = openBoth({ disablePointerDismissal: true });
		const backdropPress = { primary: true, hasBackdrop: dialog.hasBackdrop, onOwnBackdrop: true };
		expect(dialog.dismissesOnOutsidePress(backdropPress)).toBe(false);
		// The popover doesn't claim an Escape that the dialog open in its tree answers.
		const key = {} as never;
		popover.dismiss.claimEscape(key);
		expect(popover.dismiss.pageEscape(key)).toBe(null);
		expect(popover.open).toBe(true);

		pageEscape(popover, dialog.popup);

		expect(dialog.popup.open).toBe(false);
		expect(popover.open).toBe(true);
		expect(onPopoverOpenChange).not.toHaveBeenCalled();
	});
});
