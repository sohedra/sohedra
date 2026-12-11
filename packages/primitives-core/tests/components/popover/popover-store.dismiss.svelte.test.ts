// PopoverStore's dismissal across stacked popovers: an Escape that reaches the page closes the
// popover opened last, whatever popup an older one remounted or a nested one closed.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fakeElement } from "../../kit/kit-fake-platform.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";

type Popup = ReturnType<typeof createPopover>["store"]["popup"];

/** A popover in `tree` under `parentId`, its node joined as its Positioner joins it. */
function popover(tree: PopupTree, id: string, parentId: string | null) {
	const onOpenChange = vi.fn();
	const { store } = createPopover({ onOpenChange }, { tree });
	root(() => {
		// The node is in the tree while the Positioner is mounted.
		$effect(() => store.popup.joinPopupTree(id, parentId));
	});
	flushSync();
	return { popup: store.popup, onOpenChange };
}

function setOpen(popup: Popup, open: boolean) {
	popup.setOpen(open, changeDetails(REASONS.triggerPress));
	flushSync();
}

/** An Escape that reaches the page, which each popup's listener claims before any answers. */
function escape(...popups: Popup[]) {
	const key = {} as never;
	for (const popup of popups) {
		popup.dismiss.claimEscape(key);
	}
	for (const popup of popups) {
		popup.dismiss.pageEscape(key);
	}
	flushSync();
}

describe("Popover dismissal across stacked popovers", () => {
	describe("when Escape reaches the page", () => {
		it("closes the popover opened last after an older one remounts its popup", () => {
			const first = popover(new PopupTree(), "first", null);
			const second = popover(new PopupTree(), "second", null);
			first.popup.setPopupElement(fakeElement("first-popup"));
			setOpen(first.popup, true);
			setOpen(second.popup, true);

			first.popup.setPopupElement(null);
			first.popup.setPopupElement(fakeElement("first-popup-again"));
			flushSync();
			escape(first.popup, second.popup);

			expect([first.popup.open, second.popup.open]).toEqual([true, false]);
		});

		it("closes a popover opened while a nested one was open, not the nested one's parent", () => {
			const tree = new PopupTree();
			const first = popover(tree, "first", null);
			const nested = popover(tree, "nested", "first");
			const second = popover(new PopupTree(), "second", null);
			setOpen(first.popup, true);
			setOpen(nested.popup, true);
			setOpen(second.popup, true);
			setOpen(nested.popup, false);
			for (const { onOpenChange } of [first, nested, second]) {
				onOpenChange.mockClear();
			}

			escape(first.popup, nested.popup, second.popup);

			expect([first.popup.open, second.popup.open]).toEqual([true, false]);
			expect(first.onOpenChange).not.toHaveBeenCalled();
			expect(second.onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.escapeKey }),
			);
		});
	});
});
