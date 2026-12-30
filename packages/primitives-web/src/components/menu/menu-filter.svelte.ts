// A filterable menu on the web: the guard of its filter parts, the keys its input routes, and what
// its trigger, popup and list add while the input holds real focus and the list is navigated with
// `aria-activedescendant`.
import { isMainAxisKey } from "@sohedra/primitives-core/foundation/collection";
import {
	isTypingKey,
	localeTextFilter,
	type TextFilter,
} from "@sohedra/primitives-core/foundation/filter";
import {
	type PointerType,
	REASONS,
	warn,
	makeEventPreventable,
} from "@sohedra/primitives-core/foundation/kernel";
import { DEV } from "esm-env";
import { on } from "svelte/events";

import { isRefocusingOwner, refocusOwner } from "../../foundation/filter/index.js";
import { type FocusTarget, ROOT_OWNER_ATTRIBUTE } from "../../foundation/focus/index.js";
import {
	activeElement,
	contains,
	createChangeEventDetails,
	dispatchSyntheticClick,
	getKeyInput,
	getPointerType,
	getTarget,
	isHTMLElement,
	isTypeableElement,
	isVirtualPointerEvent,
	ownerDocument,
	ownerWindow,
	type Props,
	stopEvent,
	webPlatform,
} from "../../foundation/kernel/index.js";
import { listTriggerKeyDown } from "../../foundation/list/index.js";
import { MenuRootContext } from "./menu-context.js";
import type { MenuFilter, MenuFilterOptions } from "./menu-filter-types.js";
import type { Menu, Filter, KeyEvent } from "./menu-types.js";

/** The menu a filter part sits in and its filter; it throws outside a filterable menu. */
export function useMenuFilterPart(part: string): {
	menu: Menu;
	filter: Filter;
} {
	const menu = MenuRootContext.getOr(null);
	const filter = menu?.filter ?? null;
	if (menu === null || filter === null) {
		throw new Error(
			`Sohedra: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
		);
	}
	return { menu, filter };
}

/** The highlighted item's element. */
function highlightedItem(menu: Menu): HTMLElement | null {
	const element = menu.activeIndex === null ? null : menu.collection.elementAt(menu.activeIndex);
	return isHTMLElement(element) ? element : null;
}

/** The id of the highlighted item, which the input (or the focused list) points at. */
export function highlightedItemId(menu: Menu): string | undefined {
	return highlightedItem(menu)?.id || undefined;
}

/**
 * Routes a key on the input, or one an item that took real focus from assistive technology hands
 * back. Navigation runs the menu's own list navigation directly.
 */
export function routeMenuFilterKey(menu: Menu, filter: Filter, event: KeyEvent): void {
	const input = filter.inputElement;
	const field = input instanceof HTMLInputElement ? input : null;
	const collapsed = field !== null && field.selectionStart === field.selectionEnd;
	const item = highlightedItem(menu);
	const key = getKeyInput(event);
	switch (
		filter.keyAction(key, {
			hasText: filter.query.shown !== "",
			highlightOpensSubmenu: item?.hasAttribute("aria-haspopup") ?? false,
			caretAtStart: collapsed && field.selectionStart === 0,
			caretAtEnd: collapsed && field.selectionEnd === field.value.length,
		})
	) {
		case "edit":
			event.stopPropagation();
			if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
				listTriggerKeyDown(menu, event);
			}
			break;
		case "navigate":
			if (isMainAxisKey(event.key, menu.orientation)) {
				event.stopPropagation();
			}
			listTriggerKeyDown(menu, event);
			break;
		case "enter-list": {
			event.stopPropagation();
			const count = menu.collection.elements.length;
			const index =
				event.key === "ArrowDown" ? firstEnabled(menu, 0, 1) : firstEnabled(menu, count - 1, -1);
			if (index !== null) {
				event.preventDefault();
				menu.highlight(index, "keyboard", event);
			}
			break;
		}
		case "submenu":
			stopEvent(event);
			item?.dispatchEvent(new (ownerWindow(item).KeyboardEvent)(event.type, event));
			break;
		case "activate":
			event.preventDefault();
			if (item) {
				dispatchSyntheticClick(item, event);
			}
			break;
		case "block":
			stopEvent(event);
			break;
		case "close": {
			// Shift+Tab closes the menu and returns focus to the element that opened it. A submenu
			// returns it to the element that held focus in its parent: a filterable parent's input,
			// not its untabbable trigger.
			stopEvent(event);
			const returnElement =
				(menu.parent.type === "menu" ? menu.returnFocusTarget : undefined) ??
				menu.popup.activeTriggerElement;
			const details = createChangeEventDetails(REASONS.focusOut, event);
			menu.popup.setOpen(false, details);
			if (!details.isCanceled && isHTMLElement(returnElement)) {
				returnElement.focus();
			}
			break;
		}
		default:
			break;
	}
}

// The first item from `start` in `step`'s direction that is rendered and enabled.
function firstEnabled(menu: Menu, start: number, step: 1 | -1): number | null {
	const elements = menu.collection.elements;
	for (let index = start; index >= 0 && index < elements.length; index += step) {
		const element = elements[index];
		if (isHTMLElement(element) && element.getAttribute("aria-disabled") !== "true") {
			return index;
		}
	}
	return null;
}

/**
 * What a filterable menu adds to its triggers: every trigger notes a screen reader's press
 * (`pressProps`), which opens the popup with focus on the input; while the popup is open, its own
 * trigger sends the vertical arrows and typing to the input, which holds focus (`props`).
 */
export function useMenuFilterTrigger(
	menu: Menu,
	filter: Filter,
): { readonly pressProps: Props; readonly props: Props } {
	return {
		pressProps: {
			onpointerdown(event: PointerEvent) {
				filter.pressed(isVirtualPointerEvent(event));
			},
		},
		props: {
			onkeydown(event: KeyEvent) {
				const input = filter.inputElement;
				if (!menu.popup.open || !isHTMLElement(input) || menu.parent.type === "menubar") {
					return;
				}
				if (event.key === "ArrowUp" || event.key === "ArrowDown") {
					input.focus({ preventScroll: true });
					routeMenuFilterKey(menu, filter, event);
					event.preventDefault();
					makeEventPreventable(event).preventSohedraHandler();
				} else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
					// The cross-axis keys open and close submenus, which the trigger doesn't relay.
					makeEventPreventable(event).preventSohedraHandler();
				} else if (isTypingKey(getKeyInput(event))) {
					input.focus({ preventScroll: true });
				}
			},
		},
	};
}

/**
 * The initial focus of a filterable menu's popup, a dialog holding the input: the input, unless
 * the menu opened on hover or by touch; a submenu only when opened from the keyboard or a press.
 */
export function menuFilterInitialFocus(menu: Menu, filter: Filter): FocusTarget {
	const reason = menu.popup.openChangeReason;
	const mayFocusInput =
		menu.parent.type !== "menu" ||
		(menu.popup.open &&
			(menu.popup.openMethod === "keyboard" ||
				reason === REASONS.listNavigation ||
				reason === REASONS.triggerHover ||
				reason === REASONS.triggerPress));
	if (!mayFocusInput) {
		return false;
	}
	return () => {
		const method = menu.popup.openMethod;
		const touchOpen = (method === "touch" || method === "pen") && !filter.virtualPress;
		if (menu.popup.openChangeReason === REASONS.triggerHover || touchOpen) {
			return false;
		}
		const input = filter.inputElement;
		return isHTMLElement(input) ? input : false;
	};
}

/**
 * What a filterable menu adds to its popup, a dialog whose input keeps focus while the pointer
 * moves over it. Call once while the popup initialises.
 */
export function useMenuFilterPopup(menu: Menu, filter: Filter): { readonly props: Props } {
	// Bookkeeping nothing renders: the last pointer type (a mouse until a pointer says otherwise),
	// and an element of a nested popup that has focus.
	let pointerType: PointerType = "mouse";
	let nestedFocus: HTMLElement | null = null;
	const trackPointerType = (event: PointerEvent) => {
		pointerType = getPointerType(event) || "mouse";
	};
	// Nested popups (a submenu, a dialog an item opened) are portalled, so their focus events
	// don't reach this popup: the document reports focus that lands in one while this popup is open.
	$effect(() => {
		const positioner = menu.popup.positionerElement as HTMLElement | null;
		if (!menu.popup.open || !positioner) {
			return;
		}
		const onFocusIn = (event: FocusEvent) => {
			const target = getTarget(event);
			if (!isHTMLElement(target) || contains(positioner, target) || isRefocusingOwner()) {
				return;
			}
			const tree = menu.popup.tree;
			const nested = tree
				?.children(menu.popup.nodeId, { includeClosed: true })
				.some((node) => contains(node.context?.positionerElement ?? null, target));
			if (nested) {
				nestedFocus = target;
			}
		};
		return on(ownerDocument(positioner), "focusin", onFocusIn, { capture: true });
	});
	if (DEV) {
		// Tells the developer, while the menu is open, that its input is missing.
		$effect(() => {
			if (menu.popup.open && filter.inputElement === null) {
				warn(
					"A filterable menu opened without a <Menu.Input>. Render the input inside " +
						"<Menu.Popup>, or drop <Menu.FilterProvider> for a menu that does not filter.",
				);
			}
		});
	}
	const restoreInputFocus = (
		event: MouseEvent & { currentTarget: HTMLElement },
		enteredTrigger: boolean,
	) => {
		const input = filter.inputElement;
		if (!menu.popup.open || !isHTMLElement(input)) {
			return;
		}
		const popup = event.currentTarget;
		const focused = activeElement(ownerDocument(popup));
		if (focused === input || contains(popup, focused)) {
			return;
		}
		// Only a pointer really over this popup counts: the composed path holds this popup as the
		// nearest one, and a closing popup doesn't take focus back during its exit transition.
		let submenuTrigger: HTMLElement | null = null;
		const nearestPopup = event.composedPath().find((node) => {
			if (!isHTMLElement(node)) {
				return false;
			}
			if (node.getAttribute("role") === "dialog" || node.hasAttribute(ROOT_OWNER_ATTRIBUTE)) {
				return true;
			}
			if (node.hasAttribute("aria-haspopup")) {
				submenuTrigger = node;
			}
			return false;
		});
		if (nearestPopup !== popup) {
			return;
		}
		// A nested popup that took focus keeps it while the pointer moves over this popup; entering
		// a submenu trigger hands focus back to the input.
		const trigger: HTMLElement | null = submenuTrigger;
		if (nestedFocus && !(enteredTrigger && trigger)) {
			return;
		}
		if (
			enteredTrigger &&
			trigger &&
			event.relatedTarget instanceof Element &&
			contains(trigger, event.relatedTarget)
		) {
			return;
		}
		refocusOwner(input);
	};
	return {
		props: {
			"aria-orientation": undefined,
			onmousedown(event: MouseEvent) {
				// A press on the popup's own background keeps focus on the input.
				if (getTarget(event) === event.currentTarget) {
					event.preventDefault();
				}
			},
			onpointerdown(event: PointerEvent) {
				trackPointerType(event);
				filter.pressed(isVirtualPointerEvent(event));
			},
			onpointerover: trackPointerType,
			onpointermove: trackPointerType,
			onmousemove(event: MouseEvent & { currentTarget: HTMLElement }) {
				if (pointerType === "mouse") {
					restoreInputFocus(event, false);
				}
			},
			onmouseover(event: MouseEvent & { currentTarget: HTMLElement }) {
				if (pointerType === "mouse" && nestedFocus) {
					restoreInputFocus(event, true);
				}
			},
			onfocusin(event: FocusEvent & { currentTarget: HTMLElement }) {
				const target = getTarget(event);
				const input = filter.inputElement;
				if (target === input) {
					nestedFocus = null;
				}
				// Focus on the popup itself, the focus manager's fallback, moves on to the input.
				if (menu.popup.open && target === event.currentTarget && isHTMLElement(input)) {
					input.focus({ preventScroll: true });
				}
			},
			onkeydown(event: KeyEvent) {
				const target = getTarget(event) as Element | null;
				if (target === filter.inputElement || isTypeableElement(target)) {
					return;
				}
				// A key that lands on an item a screen reader focused goes back to the input.
				const input = filter.inputElement;
				if (
					isHTMLElement(input) &&
					contains(event.currentTarget, target) &&
					!event.defaultPrevented &&
					activeElement(ownerDocument(input)) !== input
				) {
					refocusOwner(input);
					routeMenuFilterKey(menu, filter, event);
					// The popup's own list navigation would move once more.
					if (event.defaultPrevented) {
						makeEventPreventable(event).preventSohedraHandler();
					}
				}
			},
		},
	};
}

/**
 * What a filterable menu adds to its list: it isn't in the tab order, a press on its own content
 * hands focus back to the input, and keys that land on it navigate in place or go back to the input.
 */
export function useMenuFilterList(menu: Menu, filter: Filter): { readonly props: Props } {
	// Set from a press until the focus it causes, which on touch arrives after the touch ends.
	let pointerPress = false;
	return {
		props: {
			tabindex: -1,
			onfocus(event: FocusEvent & { currentTarget: HTMLElement }) {
				const input = filter.inputElement;
				const pressed = pointerPress;
				pointerPress = false;
				// A press on the list's own content (its background, a group, a group label) returns
				// focus to the input; a screen reader moving its cursor onto the list keeps it there, so
				// the items stay reachable.
				if (
					pressed &&
					isHTMLElement(input) &&
					event.relatedTarget === input &&
					getTarget(event) === event.currentTarget
				) {
					refocusOwner(input);
				}
			},
			onpointermove() {
				filter.modality.pointer();
			},
			onpointerdown() {
				filter.modality.pointer();
				pointerPress = true;
			},
			onclick() {
				pointerPress = false;
			},
			onpointercancel() {
				pointerPress = false;
			},
			onkeydown(event: KeyEvent) {
				const input = filter.inputElement;
				const target = getTarget(event) as Element | null;
				const inputFocused = isHTMLElement(input) && activeElement(ownerDocument(input)) === input;
				const fromNestedPopup = !contains(event.currentTarget, target);
				if (!isHTMLElement(input) || inputFocused || fromNestedPopup) {
					if (isMainAxisKey(event.key, menu.orientation) && !event.shiftKey && !event.altKey) {
						event.stopPropagation();
					}
					return;
				}
				if (event.defaultPrevented) {
					return;
				}
				refocusOwner(input);
				routeMenuFilterKey(menu, filter, event);
			},
		},
	};
}

// One filter per locale and options: a component calling it on every render gets the same one.
const FILTERS = new Map<string, TextFilter>();

/**
 * Returns the text filters a filterable menu's `filter` can use: by default they ignore case,
 * accents and punctuation.
 */
export function useFilter(options: MenuFilterOptions = {}): MenuFilter {
	const { locale, ...collatorOptions } = options;
	const key = JSON.stringify([locale ?? null, collatorOptions]);
	let filter = FILTERS.get(key);
	if (filter === undefined) {
		filter = localeTextFilter(webPlatform.locale, locale, collatorOptions);
		FILTERS.set(key, filter);
	}
	return filter;
}
