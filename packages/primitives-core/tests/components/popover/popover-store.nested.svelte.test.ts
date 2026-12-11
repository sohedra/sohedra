// PopoverStore with a popup nested in its own: a popover in its tree (kept mounted while closed,
// leaving the tree while open, opened on hover), a menu whose triggers it holds, and a tooltip,
// which joins no tree.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { PopupHover } from "../../../src/foundation/hover/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { PopupTree } from "../../../src/foundation/popup-base/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fakeElement } from "../../kit/kit-fake-platform.js";
import { createMenu } from "../../kit/kit-menu.svelte.js";
import { createPopover } from "../../kit/kit-popover.svelte.js";

type Popup = ReturnType<typeof createPopover>["store"]["popup"];
/** Any popup's dismissal: a popover's or a menu's. */
type Dismissable = Pick<Popup, "dismiss">;

/**
 * A popover in `tree` under `parentId`, its node joined as its Positioner joins it, with that
 * Positioner's element. `leave()` takes the node out, as the Positioner unmounting does.
 */
function popover(tree: PopupTree, id: string, parentId: string | null) {
	const onOpenChange = vi.fn();
	const result = createPopover({ onOpenChange }, { tree });
	const positioner = fakeElement(`${id}-positioner`);
	result.store.popup.setPositionerElement(positioner);
	const leave = root(() => {
		// The node is in the tree while the Positioner is mounted.
		$effect(() => result.store.popup.joinPopupTree(id, parentId));
	});
	flushSync();
	return { ...result, popup: result.store.popup, positioner, onOpenChange, leave };
}

/** Opens `popup` by a press, or by a hover. */
function open(popup: Popup, { hover = false }: { hover?: boolean } = {}) {
	const eventType = hover ? "mouseenter" : "click";
	popup.setOpen(
		true,
		changeDetails(hover ? REASONS.triggerHover : REASONS.triggerPress, eventType),
		{ eventType },
	);
	flushSync();
}

function close(popup: Popup) {
	popup.setOpen(false, changeDetails(REASONS.triggerPress));
	flushSync();
}

/** An Escape that reaches the page, which each popup's listener claims before any answers. */
function escape(...popups: Dismissable[]) {
	const key = {} as never;
	for (const popup of popups) {
		popup.dismiss.claimEscape(key);
	}
	for (const popup of popups) {
		popup.dismiss.pageEscape(key);
	}
	flushSync();
}

/** A press with a pointer that lands on `target`, as one event. */
function pressOn(target: object, ...popups: Dismissable[]) {
	const press = {
		event: {} as never,
		eventType: "click" as const,
		target: target as Element,
		pressBacked: true,
		ignored: false,
	};
	for (const popup of popups) {
		popup.dismiss.wholePress(press, "mouse");
	}
	flushSync();
}

/** The parent's popup hover, as its Popup part wires it. */
function popupHover(parent: ReturnType<typeof popover>) {
	return new PopupHover(() => ({ enabled: true, closeDelay: 0 }), {
		popup: parent.popup,
		scheduler: parent.scheduler,
	});
}

describe("Popover nested in a popover", () => {
	it("closes on Escape and on an outside press while a kept-mounted popover nested in it is closed", () => {
		const tree = new PopupTree();
		const parent = popover(tree, "parent", null);
		const child = popover(tree, "child", "parent");
		open(parent.popup);

		escape(parent.popup, child.popup);
		expect(parent.popup.open).toBe(false);

		open(parent.popup);
		pressOn(fakeElement("outside"), parent.popup, child.popup);
		expect(parent.popup.open).toBe(false);
	});

	it("closes on Escape once a nested popover closed after its portal unmounted while open", () => {
		const tree = new PopupTree();
		const parent = popover(tree, "parent", null);
		const child = popover(tree, "child", "parent");
		open(parent.popup);
		open(child.popup);

		child.leave();
		close(child.popup);
		escape(parent.popup, child.popup);

		expect(parent.popup.open).toBe(false);
	});

	describe("opened on hover", () => {
		it("closes on leave while a kept-mounted popover nested in it is closed", () => {
			const tree = new PopupTree();
			const parent = popover(tree, "parent", null);
			popover(tree, "child", "parent");
			open(parent.popup, { hover: true });

			popupHover(parent).leave({} as never, { enabledTrigger: false, descendant: false });
			parent.scheduler.advance(0);
			flushSync();

			expect(parent.popup.open).toBe(false);
		});

		it("stays open when the pointer leaves it for an open popover nested in it", () => {
			const tree = new PopupTree();
			const parent = popover(tree, "parent", null);
			const child = popover(tree, "child", "parent");
			open(parent.popup, { hover: true });
			open(child.popup, { hover: true });

			// The open child in the tree keeps it open, wherever the platform says the pointer went.
			popupHover(parent).leave({} as never, { enabledTrigger: false, descendant: false });
			parent.scheduler.advance(0);
			flushSync();

			expect(parent.popup.open).toBe(true);
			expect(child.popup.open).toBe(true);
		});
	});
});

describe("Popover holding the triggers of a nested menu", () => {
	/** A popover with a menu in its tree whose two triggers are in the popover's Positioner. */
	function setup() {
		const tree = new PopupTree();
		const parent = popover(tree, "popover", null);
		const menu = createMenu({}, { tree, parentNodeId: "popover" });
		root(() => {
			// The menu's node is in the popover's tree while its Positioner is mounted.
			$effect(() => menu.store.joinPopupTree("menu"));
		});
		const first = fakeElement("menu-1", parent.positioner);
		const second = fakeElement("menu-2", parent.positioner);
		for (const [id, trigger] of [
			["m1", first],
			["m2", second],
		] as const) {
			menu.store.popup.registerTrigger(id, trigger as unknown as Element, {
				payload: undefined,
				disabled: false,
				openOnHover: false,
				delay: 0,
				closeDelay: 0,
				treeLocation: { tree: null, parentNodeId: null },
			});
		}
		flushSync();
		open(parent.popup);
		parent.onOpenChange.mockClear();
		const pressMenu = (trigger: object) => {
			pressOn(trigger, parent.popup, menu.store.popup);
			menu.store.popup.setOpen(true, changeDetails(REASONS.triggerPress, "click", trigger), {
				eventType: "click",
			});
			flushSync();
		};
		return { parent, menu: menu.store.popup, first, second, pressMenu };
	}

	it("stays open while pressing between the triggers of a nested menu", () => {
		const { parent, menu, first, second, pressMenu } = setup();
		pressMenu(first);
		expect(menu.anchorElement).toBe(first);

		pressMenu(second);

		expect(menu.anchorElement).toBe(second);
		expect(parent.popup.open).toBe(true);
		expect(parent.onOpenChange).not.toHaveBeenCalled();
	});

	it("closes on Escape after a nested menu that switched triggers has closed", () => {
		const { parent, menu, first, second, pressMenu } = setup();
		pressMenu(first);
		pressMenu(second);

		escape(parent.popup, menu);
		expect(menu.open).toBe(false);
		expect(parent.popup.open).toBe(true);

		escape(parent.popup, menu);
		expect(parent.popup.open).toBe(false);
	});
});

describe("Popover with a popup from another tree nested in it", () => {
	it("closes when opened on hover and the pointer leaves it for a tooltip opened in it", () => {
		const tree = new PopupTree();
		const parent = popover(tree, "parent", null);
		open(parent.popup, { hover: true });

		// A tooltip joins no tree, so the platform finds no descendant where the pointer went.
		popupHover(parent).leave({} as never, { enabledTrigger: false, descendant: false });
		parent.scheduler.advance(0);
		flushSync();

		expect(parent.popup.open).toBe(false);
	});
});
