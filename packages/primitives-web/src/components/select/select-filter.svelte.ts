import { isCrossAxisCloseKey } from "@sohedra/primitives-core/foundation/collection";
// A filterable select on the web: the guard of its filter parts, the keys its input routes, and
// what its trigger, popup and list add while the input holds focus.
import { isTypingKey, localeTextFilter } from "@sohedra/primitives-core/foundation/filter";
import {
	createChangeEventDetails,
	REASONS,
	warn,
} from "@sohedra/primitives-core/foundation/kernel";
import type { SelectFilterMode, SelectStore } from "@sohedra/primitives-core/select";
import { DEV } from "esm-env";
import type { Attachment } from "svelte/attachments";

import { isRefocusingOwner, refocusOwner } from "../../foundation/filter/index.js";
import {
	activeElement,
	attachmentProps,
	contains,
	dispatchSyntheticClick,
	getKeyInput,
	getTarget,
	isHTMLElement,
	isTypeableElement,
	isVirtualPointerEvent,
	makeEventPreventable,
	ownerDocument,
	type Props,
	stopEvent,
	webPlatform,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { listTriggerKeyDown } from "../../foundation/list/index.js";
import { SelectRootContext } from "./select-context.js";
import type { SelectFilter, SelectFilterOptions } from "./select-types.js";

// The root of a popup that a menu nests inside another popup.
const ROOT_OWNER_ATTRIBUTE = "data-rootownerid";

type Select = SelectStore<WebTypes>;
type Filter = SelectFilterMode<WebTypes>;

/**
 * The select a filter part sits in and its filter; it throws outside a select wrapped in
 * Select.FilterProvider.
 */
export function useSelectFilterPart(part: string): { select: Select; filter: Filter } {
	const select = SelectRootContext.getOr(null);
	const filter = select?.filter ?? null;
	if (select === null || filter === null) {
		throw new Error(
			`Sohedra: <Select.${part}> must be placed in a select wrapped in <Select.FilterProvider>.`,
		);
	}
	return { select, filter };
}

/** The highlighted item's element. */
function highlightedItem(select: Select): HTMLElement | null {
	const element = select.collection.elementAt(select.activeIndex);
	return isHTMLElement(element) ? element : null;
}

/** The id of the highlighted item, which the input (or the focused list) points at. */
export function highlightedItemId(select: Select): string | undefined {
	return highlightedItem(select)?.id || undefined;
}

/**
 * Routes a key on the input, which holds focus while the list is navigated virtually; `hasText`
 * says whether the input has text. Navigation runs the select's list navigation directly.
 */
export function useSelectFilterKeyDown(
	select: Select,
	filter: Filter,
): (event: KeyboardEvent & { currentTarget: HTMLElement }, hasText: boolean) => void {
	const navigate = (event: KeyboardEvent & { currentTarget: HTMLElement }) =>
		listTriggerKeyDown(select, event);
	return (event, hasText) => {
		const input = getKeyInput(event);
		switch (filter.keyAction(input, hasText)) {
			case "edit":
				event.stopPropagation();
				// Typing ends pointer modality, so a result change that moves the highlighted item out
				// from under a resting pointer doesn't clear the highlight.
				if (isTypingKey(input)) {
					navigate(event);
				}
				break;
			case "navigate":
				// The popup's own list navigation mustn't move the highlight a second time.
				if (input.key === "ArrowUp" || input.key === "ArrowDown") {
					event.stopPropagation();
				}
				navigate(event);
				break;
			case "activate": {
				event.preventDefault();
				const item = highlightedItem(select);
				if (item) {
					dispatchSyntheticClick(item, event);
				}
				break;
			}
			case "block":
				stopEvent(event);
				break;
			case "close": {
				// Shift+Tab closes the popup and returns focus to the trigger, as in a plain select.
				stopEvent(event);
				const details = createChangeEventDetails<typeof REASONS.focusOut, {}, WebTypes>(
					REASONS.focusOut,
					event,
				);
				select.popup.setOpen(false, details);
				const trigger = select.triggerElement;
				if (!details.isCanceled && isHTMLElement(trigger)) {
					trigger.focus();
				}
				break;
			}
			default:
				break;
		}
	};
}

/**
 * What a filterable select adds to its trigger: a screen reader's press is noted, and while the
 * popup is open the vertical arrows and typing go to the input, which holds focus.
 */
export function useSelectFilterTrigger(select: Select, filter: Filter): { readonly props: Props } {
	const route = useSelectFilterKeyDown(select, filter);
	return {
		props: {
			onpointerdown(event: PointerEvent) {
				filter.triggerPressed(isVirtualPointerEvent(event));
			},
			onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
				const input = filter.inputElement;
				if (!select.popup.open || !isHTMLElement(input)) {
					return;
				}
				if (event.key === "ArrowUp" || event.key === "ArrowDown") {
					input.focus({ preventScroll: true });
					// The trigger only relays the vertical arrows, which navigate with or without text.
					route(event, false);
					event.preventDefault();
					makeEventPreventable(event).preventSohedraHandler();
				} else if (isTypingKey(getKeyInput(event))) {
					input.focus({ preventScroll: true });
				}
			},
		},
	};
}

/**
 * What a filterable select adds to its popup, whose input keeps focus while the pointer moves over
 * it: a press on its own background keeps focus, a mouse over it hands focus back to the input,
 * and focus on the popup itself moves on to the input.
 */
export function useSelectFilterPopup(
	select: Select,
	filter: Filter,
	rtl: () => boolean,
): { readonly props: Props } {
	// Focus that entered a nested popup stays there while the pointer crosses this one.
	let nestedFocus: Element | null = null;
	// A tap fires compatibility mouse events, which must not focus the input (and raise a keyboard).
	let pointerType = "mouse";
	const trackPointerType = (event: PointerEvent) => {
		pointerType = event.pointerType || "mouse";
	};
	if (DEV) {
		// Warns, in the console, of an open filterable select without its input.
		$effect(() => {
			if (select.popup.open && filter.inputElement === null) {
				warn(
					"A filterable select opened without a <Select.Input>. Render the input inside " +
						"<Select.Popup>, or drop <Select.FilterProvider> for a select that does not filter.",
				);
			}
		});
	}
	const restoreInputFocus = (event: MouseEvent & { currentTarget: HTMLElement }) => {
		const input = filter.inputElement;
		if (!select.popup.open || !isHTMLElement(input)) {
			return;
		}
		const popup = event.currentTarget;
		const focused = activeElement(ownerDocument(popup));
		if (focused === input || contains(popup, focused)) {
			return;
		}
		// Nested popups are portalled: only a pointer really over this popup counts.
		const nearestPopup = event
			.composedPath()
			.find(
				(node) =>
					isHTMLElement(node) &&
					(node.getAttribute("role") === "dialog" || node.hasAttribute(ROOT_OWNER_ATTRIBUTE)),
			);
		if (nearestPopup !== popup || nestedFocus) {
			return;
		}
		refocusOwner(input);
	};
	return {
		props: {
			// The input owns the highlight, and a dialog has no orientation.
			"aria-activedescendant": undefined,
			"aria-orientation": undefined,
			onmousedown(event: MouseEvent) {
				// A press on the popup's own background keeps focus on the input.
				if (getTarget(event) === event.currentTarget) {
					event.preventDefault();
				}
			},
			onpointerdown: trackPointerType,
			onpointerover: trackPointerType,
			onpointermove: trackPointerType,
			onmousemove(event: MouseEvent & { currentTarget: HTMLElement }) {
				if (pointerType === "mouse") {
					restoreInputFocus(event);
				}
			},
			onfocusin(event: FocusEvent & { currentTarget: HTMLElement }) {
				const target = getTarget(event);
				const input = filter.inputElement;
				if (target === input) {
					nestedFocus = null;
				} else if (
					isHTMLElement(target) &&
					!contains(event.currentTarget, target) &&
					!isRefocusingOwner()
				) {
					nestedFocus = target;
				}
				// Focus on the popup itself, the focus manager's fallback, moves on to the input.
				if (select.popup.open && target === event.currentTarget && isHTMLElement(input)) {
					input.focus({ preventScroll: true });
				}
			},
			onkeydown(event: KeyboardEvent) {
				const target = getTarget(event);
				if (target === filter.inputElement || isTypeableElement(target as Element | null)) {
					return;
				}
				// A nested popup's close key, bubbling through this popup, hands focus back to the input.
				if (isCrossAxisCloseKey(event.key, "vertical", rtl())) {
					const input = filter.inputElement;
					if (isHTMLElement(input)) {
						input.focus({ preventScroll: true });
					}
					event.stopPropagation();
				}
			},
		},
	};
}

/**
 * What a filterable select adds to its list: it isn't in the tab order, a press on its own content
 * hands focus back to the input, and keys that land on it (a screen reader's cursor, a scrollbar
 * press) navigate in place or go back to the input.
 */
export function useSelectFilterList(
	select: Select,
	filter: Filter,
): { readonly props: Props; readonly focused: boolean } {
	const route = useSelectFilterKeyDown(select, filter);
	let focused = $state(false);
	// Set from a press until the focus it causes, which on touch arrives after the touch ends.
	let pointerPress = false;
	return {
		get focused() {
			return focused;
		},
		props: {
			tabindex: -1,
			onfocus(event: FocusEvent & { currentTarget: HTMLElement }) {
				const input = filter.inputElement;
				const pressed = pointerPress;
				pointerPress = false;
				const onList = getTarget(event) === event.currentTarget;
				if (onList) {
					focused = true;
				}
				// A press on the list's own content returns focus to the input; a screen reader moving
				// its cursor onto the list keeps it there, so the options stay reachable.
				if (pressed && isHTMLElement(input) && event.relatedTarget === input && onList) {
					refocusOwner(input);
				}
			},
			onblur(event: FocusEvent & { currentTarget: HTMLElement }) {
				if (getTarget(event) === event.currentTarget) {
					focused = false;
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
			onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
				const input = filter.inputElement;
				const target = getTarget(event) as Element | null;
				if (
					!isHTMLElement(input) ||
					activeElement(ownerDocument(input)) === input ||
					!contains(event.currentTarget, target) ||
					// An item that already acted on the key keeps it.
					event.defaultPrevented
				) {
					return;
				}
				// A screen reader that focused the list reads the items through its
				// `aria-activedescendant`, so the list navigates in place until the highlight steps out.
				if (target === event.currentTarget) {
					const { key } = event;
					if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
						event.stopPropagation();
						listTriggerKeyDown(select, event);
						if (select.activeIndex === null) {
							refocusOwner(input);
						}
						return;
					}
					const item = highlightedItem(select);
					if ((key === "Enter" || key === " ") && item) {
						event.preventDefault();
						dispatchSyntheticClick(item, event);
						return;
					}
				}
				// Focus inside the list while the input owns the keyboard goes back to the input, and the
				// key is routed as the input would; a typed character follows focus into the input.
				refocusOwner(input);
				route(event, filter.query.shown !== "");
			},
		},
	};
}

/**
 * Returns the text filters a filterable select's `filter` can use: by default they ignore case,
 * accents and punctuation.
 */
export function useFilter(options: SelectFilterOptions = {}): SelectFilter {
	const { locale, ...collatorOptions } = options;
	return localeTextFilter(webPlatform.locale, locale, collatorOptions);
}

/**
 * Whether the part's element carries an `aria-label`, its user's or one its `render` snippet puts
 * after the part's props (which the part can't see): a labelled element needs no `aria-labelledby`.
 */
export function useFilterRenderedLabel(): { readonly labelled: boolean; readonly props: Props } {
	let labelled = $state(false);
	const attach: Attachment<HTMLElement> = (element) => {
		const read = () => {
			labelled = element.hasAttribute("aria-label");
		};
		read();
		const observer = new MutationObserver(read);
		observer.observe(element, { attributes: true, attributeFilter: ["aria-label"] });
		return () => observer.disconnect();
	};
	return {
		get labelled() {
			return labelled;
		},
		props: attachmentProps(attach),
	};
}
