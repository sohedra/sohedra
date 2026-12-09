// The submenus of filterable menus on the web: a filterable submenu's keys on its trigger and
// popup and where its focus returns, its trigger's place in a filterable parent, and a plain
// submenu handing focus back to a filterable parent, which keeps real focus on its input.
import {
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
	isMainAxisKey,
} from "@sohedra/primitives-core/foundation/collection";
import { REASONS, watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenChangeDetails } from "@sohedra/primitives-core/foundation/popup";
import {
	menuClosedByKey,
	menuFilterSubmenuOpenChange,
	menuFilterSubmenuPressEntersInput,
	type MenuRootView,
} from "@sohedra/primitives-core/menu";
import { untrack } from "svelte";

import {
	activeElement,
	contains,
	createChangeEventDetails,
	fallbackEvent,
	isHTMLElement,
	isVirtualPointerEvent,
	makeEventPreventable,
	ownerDocument,
	type Props,
	stopEvent,
	webScheduler,
	type WebTypes,
} from "../../foundation/kernel/index.js";

type Menu = MenuRootView<WebTypes>;
type KeyEvent = KeyboardEvent & { currentTarget: HTMLElement };

/** What a filterable submenu gives its trigger and popup. */
export interface MenuFilterSubmenuPort {
	/** Where focus returns as the submenu closes: what held it in the parent, else the trigger. */
	returnElement(): HTMLElement | null;
	/** A key on the trigger: it moves along the parent, enters or leaves the submenu. */
	triggerKeyDown(event: KeyEvent): void;
	/** A key on the popup: the cross-axis close key leaves the submenu. */
	popupKeyDown(event: KeyboardEvent): void;
}

// Where the keyboard entered the submenu from: the element that held focus, and the trigger.
interface ParentReference {
	readonly reference: HTMLElement;
	readonly trigger: HTMLElement;
}

/** The element that holds real focus in a menu: a filterable one's input. */
function focusOwner(menu: Menu): HTMLElement | null {
	const input = untrack(() => menu.filter?.inputElement ?? null);
	return isHTMLElement(input) ? input : null;
}

/**
 * A filterable submenu's navigation: its trigger moves along the parent list and enters or
 * leaves the submenu with the keys of both menus' orientations, and a close returns real focus to
 * what held it in the parent. `null` for any other menu. Call once while the Root initialises.
 */
export function useMenuFilterSubmenu(
	submenu: Menu,
	rtl: () => boolean,
): MenuFilterSubmenuPort | null {
	if (submenu.filter === null || submenu.parent.type !== "menu") {
		return null;
	}
	const parent = submenu.parent.store;
	const parentFilters = parent.filter !== null;
	// Bookkeeping nothing renders: where the keyboard entered the submenu from.
	let parentReference: ParentReference | null = null;

	function enter(trigger: HTMLElement, event: KeyboardEvent | undefined): void {
		const focused = parentFilters ? focusOwner(parent) : activeElement(ownerDocument(trigger));
		if (isHTMLElement(focused)) {
			parentReference = { reference: focused, trigger };
			parent.highlight(null, event ? "keyboard" : undefined, event);
		}
	}

	function exit(event: KeyboardEvent): void {
		if (parentReference) {
			parentReference.reference.focus({ preventScroll: true });
			parent.highlightItem(parentReference.trigger, "keyboard", event);
		}
	}

	function returnElement(): HTMLElement | null {
		const own = untrack(() => submenu.popup.activeTriggerElement);
		return (
			parentReference?.reference ??
			(parentFilters ? focusOwner(parent) : null) ??
			(isHTMLElement(own) ? own : null)
		);
	}

	function openChanged(details: OpenChangeDetails<WebTypes>): void {
		const trigger = details.trigger;
		const event = details.event;
		const change = menuFilterSubmenuOpenChange({
			open: details.open,
			reason: details.reason,
			keyboardClick: event instanceof MouseEvent && event.detail === 0,
		});
		if (!details.open) {
			if (change === "escape-close" && isHTMLElement(trigger)) {
				parent.highlightItem(trigger, "keyboard", details.event);
				// The popup returns focus to the element that can hold it: the parent's input rather
				// than its untabbable trigger.
				parentReference = { reference: (parentFilters && focusOwner(parent)) || trigger, trigger };
			}
			return;
		}
		parentReference = null;
		if (isHTMLElement(trigger) && change !== null) {
			// A keyboard click reports its click, which isn't the key that opened the submenu.
			enter(trigger, change === "key-open" && event instanceof KeyboardEvent ? event : undefined);
		}
	}

	function moveInParent(from: HTMLElement, event: KeyboardEvent): void {
		const item = parent.stepHighlight(from, event.key, event);
		if (isHTMLElement(item)) {
			item.scrollIntoView?.({ block: "nearest", inline: "nearest" });
			if (!parentFilters) {
				item.focus({ preventScroll: true });
			}
		}
	}

	function close(event: KeyboardEvent): void {
		if (!untrack(() => submenu.popup.open)) {
			return;
		}
		// The key can reach the popup again on its highlighted item, so it can't bubble to the
		// parent: a close key that also moves the parent moves it from here.
		stopEvent(event);
		const trigger = untrack(() => submenu.popup.activeTriggerElement);
		const details = createChangeEventDetails(REASONS.listNavigation, event);
		submenu.popup.setOpen(false, details);
		if (!details.isCanceled) {
			exit(event);
		}
		const open = untrack(() => submenu.popup.open);
		// A pointer opening left no reference: focus returns here.
		const target = returnElement();
		if (!open && target && activeElement(ownerDocument(target)) !== target) {
			target.focus();
		}
		if (!open && isHTMLElement(trigger) && isMainAxisKey(event.key, parent.orientation)) {
			moveInParent(trigger, event);
		}
	}

	// A plain parent has no input: a hover close returns focus to the trigger, as a plain
	// submenu's does, instead of leaving it on the body once the popup unmounts.
	watch(
		() => submenu.popup.mounted,
		(mounted, wasMounted) => {
			if (mounted || !wasMounted) {
				return;
			}
			const target = returnElement();
			if (!target || !parent.popup.open) {
				return;
			}
			const doc = ownerDocument(target);
			const focused = activeElement(doc);
			const popup = submenu.popup.popupElement;
			if (focused === doc.body || contains(popup, focused)) {
				target.focus({ preventScroll: true });
			}
		},
		{ lazy: true },
	);
	// Each open change decides where the keyboard entered from.
	$effect(() => submenu.popup.events.on("openchange", openChanged));

	return {
		returnElement,
		triggerKeyDown(event) {
			const trigger = event.currentTarget;
			const open = untrack(() => submenu.popup.open);
			if (isMainAxisKey(event.key, parent.orientation)) {
				moveInParent(trigger, event);
				makeEventPreventable(event).preventSohedraHandler();
				stopEvent(event);
				return;
			}
			if (open && isCrossAxisCloseKey(event.key, submenu.orientation, rtl())) {
				close(event);
				return;
			}
			if (!isCrossAxisOpenKey(event.key, parent.orientation, rtl())) {
				return;
			}
			stopEvent(event);
			if (open) {
				// Entering an open submenu again hands the cursor to its input; the highlight stays.
				enter(trigger, event);
				focusOwner(submenu)?.focus({ preventScroll: true });
				return;
			}
			submenu.popup.setOpen(
				true,
				createChangeEventDetails(REASONS.listNavigation, event, trigger),
				{ eventType: "keydown" },
			);
		},
		popupKeyDown(event) {
			// A key composing text in the input doesn't close the submenu.
			if (event.isComposing || event.keyCode === 229) {
				return;
			}
			if (isCrossAxisCloseKey(event.key, submenu.orientation, rtl())) {
				close(event);
			}
		},
	};
}

/**
 * What a submenu trigger adds where filtering is involved: a filterable submenu is announced as a
 * dialog, a press moves into its input, and focus crossing the trigger goes straight back to the
 * input. `null` when neither menu filters. Call once while the trigger initialises.
 */
export function useMenuFilterSubmenuTrigger(submenu: Menu, parent: Menu): Props | null {
	const filter = submenu.filter;
	if (filter === null && parent.filter === null) {
		return null;
	}
	// Bookkeeping nothing renders: the pointer type of the last press, for its click.
	let pressType = "";
	return {
		// Left out for a plain submenu, whose trigger keeps the `menu` it has.
		...(filter === null ? {} : { "aria-haspopup": "dialog" }),
		onpointerdown(event: PointerEvent) {
			pressType = event.pointerType;
			filter?.pressed(isVirtualPointerEvent(event));
		},
		onclick(event: MouseEvent) {
			const type = event.detail === 0 ? "keyboard" : pressType;
			pressType = "";
			const input = focusOwner(submenu);
			// A keyboard press, or the mouse press that opened it, moves into the submenu's input.
			if (
				input &&
				untrack(() => submenu.popup.open) &&
				menuFilterSubmenuPressEntersInput(
					type,
					untrack(() => submenu.popup.openChangeReason),
				)
			) {
				input.focus({ preventScroll: true });
			}
		},
		onfocus(event: FocusEvent) {
			// A plain parent moves real focus to each item the pointer crosses: while the submenu is
			// open with focus in its input, focus goes straight back.
			const input = focusOwner(submenu);
			if (input && untrack(() => submenu.popup.open) && event.relatedTarget === input) {
				makeEventPreventable(event).preventSohedraHandler();
				input.focus({ preventScroll: true });
			}
		},
	};
}

/**
 * Closes the submenu once the parent's query filters its trigger out, which would leave it open
 * with no anchor. Call once while the trigger initialises.
 */
export function useMenuFilterSubmenuClose(submenu: Menu, visible: () => boolean): void {
	// Follows the trigger's visibility in the parent's filter.
	watch(
		() => !visible() && submenu.popup.open,
		(orphaned) => {
			if (orphaned) {
				submenu.popup.setOpen(false, createChangeEventDetails(REASONS.none, fallbackEvent()));
			}
		},
	);
}

/** What a plain submenu of a filterable parent adds to its popup. */
export interface MenuFilterParentHandoff {
	/** Real focus entering the submenu clears the parent's highlight. */
	readonly props: Props;
	/** Where focus returns as the submenu closes: the parent's input. */
	returnElement(): HTMLElement | null;
}

/**
 * A plain submenu whose parent filters. The parent keeps real focus on its input, so its trigger
 * never blurs and its return focus waits for this popup's exit: the submenu hands focus and the
 * parent's highlight back itself. `null` for any other menu. Call once while the popup initialises.
 */
export function useMenuFilterSubmenuHandoff(menu: Menu): MenuFilterParentHandoff | null {
	if (menu.filter !== null || menu.parent.type !== "menu" || menu.parent.store.filter === null) {
		return null;
	}
	const parent = menu.parent.store;

	function returnToParent(trigger: Element | null, reason: string | null): void {
		const input = focusOwner(parent);
		if (!input || untrack(() => menu.popup.open) || !untrack(() => parent.popup.open)) {
			return;
		}
		const popup = untrack(() => menu.popup.popupElement);
		if (contains(popup, activeElement(ownerDocument(input)))) {
			input.focus({ preventScroll: true });
		}
		if (menuClosedByKey(reason) && untrack(() => parent.activeIndex) === null) {
			// The closing key is gone by now: no event reports it.
			parent.highlightItem(trigger, undefined);
		}
	}

	// A parent closing in the same update (an item press) commits after this, and the trigger may
	// be gone by then: it is read now, and the handoff runs after the flush.
	watch(
		() => menu.popup.open,
		(open) => {
			if (open) {
				return;
			}
			const trigger = menu.popup.activeTriggerElement;
			const reason = menu.popup.openChangeReason;
			webScheduler.microtask(() => returnToParent(trigger, reason));
		},
		{ lazy: true },
	);

	return {
		props: {
			onfocusin() {
				// Real focus entering the submenu is when a plain parent's trigger would blur.
				if (untrack(() => parent.activeIndex) !== null) {
					parent.highlight(null);
				}
			},
		},
		returnElement: () => focusOwner(parent),
	};
}
