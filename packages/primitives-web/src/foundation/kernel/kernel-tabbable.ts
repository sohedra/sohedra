import {
	getComputedStyle,
	getNodeName,
	isHTMLElement,
	isShadowRoot,
	ownerDocument,
} from "./kernel-dom.js";
import { activeElement, closest, closestWithin, contains, elementOf } from "./kernel-shadow-dom.js";
import type { FocusableElement } from "./kernel-types.js";

const CANDIDATE_SELECTOR =
	'a[href],button,input,select,textarea,summary,details,iframe,object,embed,[tabindex],[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]';

/** The elements a user types into. */
export const TYPEABLE_SELECTOR =
	"input:not([type='hidden']):not([disabled])," +
	"[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

const INTERACTIVE_SELECTOR = `button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),${TYPEABLE_SELECTOR}`;

/**
 * Whether `element` is, or sits inside, something a press activates or a user types into. With
 * `boundary`, only such an element inside it counts, not `boundary` itself or its ancestors.
 */
export function isInteractiveElement(element: Element | null, boundary?: Element | null): boolean {
	return boundary
		? closestWithin(element, INTERACTIVE_SELECTOR, boundary) !== null
		: closest(element, INTERACTIVE_SELECTOR) !== null;
}

/** Whether `element` is one a user types into (a text field, a content-editable element). */
export function isTypeableElement(element: Element | null): boolean {
	return isHTMLElement(element) && element.matches(TYPEABLE_SELECTOR);
}

/** The inputs that take a press or a drag, and no text. */
const TEXTLESS_INPUT_SELECTOR = [
	"button",
	"checkbox",
	"color",
	"file",
	"image",
	"radio",
	"range",
	"reset",
	"submit",
]
	.map((type) => `input[type='${type}']`)
	.join();

/** Whether `element` keeps the letters typed on it, unlike a slider's or a checkbox's input. */
export function isTextField(element: Element | null): boolean {
	return isTypeableElement(element) && !element!.matches(TEXTLESS_INPUT_SELECTOR);
}

/** Whether `element` is a combobox the user types into (it keeps focus while its popup is open). */
export function isTypeableCombobox(element: Element | null): boolean {
	return !!element && element.getAttribute("role") === "combobox" && isTypeableElement(element);
}

function isHiddenByStyles(styles: CSSStyleDeclaration) {
	return styles.visibility === "hidden" || styles.visibility === "collapse";
}

/** Whether an element is rendered and visible. */
export function isElementVisible(
	element: Element | null,
	styles: CSSStyleDeclaration | null = element ? getComputedStyle(element) : null,
): boolean {
	if (!element || !element.isConnected || !styles || isHiddenByStyles(styles)) {
		return false;
	}
	if (typeof element.checkVisibility === "function") {
		return element.checkVisibility();
	}
	return styles.display !== "none" && styles.display !== "contents";
}

function getParentElement(element: Element): Element | null {
	const assignedSlot = (element as Element & { assignedSlot?: HTMLSlotElement | null })
		.assignedSlot;
	if (assignedSlot) {
		return assignedSlot;
	}
	if (element.parentElement) {
		return element.parentElement;
	}
	const rootNode = element.getRootNode();
	return isShadowRoot(rootNode) ? rootNode.host : null;
}

function getDetailsSummary(details: Element) {
	for (const child of Array.from(details.children)) {
		if (getNodeName(child) === "summary") {
			return child;
		}
	}
	return null;
}

function isWithinOpenDetailsSummary(element: Element, details: Element) {
	const summary = getDetailsSummary(details);
	return !!summary && (element === summary || contains(summary, element));
}

function isFocusableCandidate(element: Element | null): element is FocusableElement {
	const nodeName = element ? getNodeName(element) : "";
	return (
		element != null &&
		element.matches(CANDIDATE_SELECTOR) &&
		(nodeName !== "summary" ||
			(element.parentElement != null &&
				getNodeName(element.parentElement) === "details" &&
				getDetailsSummary(element.parentElement) === element)) &&
		(nodeName !== "details" || getDetailsSummary(element) == null) &&
		(nodeName !== "input" || (element as HTMLInputElement).type !== "hidden")
	);
}

function isVisibleInTabbableTree(element: Element, isAncestor: boolean) {
	const styles = getComputedStyle(element);
	if (!isAncestor) {
		return isElementVisible(element, styles);
	}
	return styles.display !== "none";
}

function isFocusableElement(element: Element | null): element is FocusableElement {
	if (!isFocusableCandidate(element) || !element.isConnected || element.matches(":disabled")) {
		return false;
	}
	for (let current: Element | null = element; current; current = getParentElement(current)) {
		const isAncestor = current !== element;
		const isSlot = getNodeName(current) === "slot";
		if (current.hasAttribute("inert")) {
			return false;
		}
		if (
			(isAncestor &&
				getNodeName(current) === "details" &&
				!(current as HTMLDetailsElement).open &&
				!isWithinOpenDetailsSummary(element, current)) ||
			current.hasAttribute("hidden") ||
			(!isSlot && !isVisibleInTabbableTree(current, isAncestor))
		) {
			return false;
		}
	}
	return true;
}

function getTabIndex(element: FocusableElement) {
	const tabIndex = element.tabIndex;
	if (tabIndex < 0) {
		const nodeName = getNodeName(element);
		if (
			nodeName === "details" ||
			nodeName === "audio" ||
			nodeName === "video" ||
			(isHTMLElement(element) && element.isContentEditable)
		) {
			return 0;
		}
	}
	return tabIndex;
}

function getNamedRadioInput(element: FocusableElement) {
	if (getNodeName(element) !== "input") {
		return null;
	}
	const input = element as HTMLInputElement;
	return input.type === "radio" && input.name !== "" ? input : null;
}

function isTabbableRadio(element: FocusableElement, candidates: FocusableElement[]) {
	const input = getNamedRadioInput(element);
	if (!input) {
		return true;
	}
	const checkedRadio = candidates.find((candidate) => {
		const radio = getNamedRadioInput(candidate);
		return radio?.name === input.name && radio.form === input.form && radio.checked;
	});
	if (checkedRadio) {
		return checkedRadio === input;
	}
	return (
		candidates.find((candidate) => {
			const radio = getNamedRadioInput(candidate);
			return radio?.name === input.name && radio.form === input.form;
		}) === input
	);
}

function getComposedChildren(container: ParentNode): Element[] {
	if (isHTMLElement(container) && getNodeName(container) === "slot") {
		const assigned = (container as HTMLSlotElement).assignedElements({ flatten: true });
		if (assigned.length > 0) {
			return assigned;
		}
	}
	if (isHTMLElement(container) && container.shadowRoot) {
		return Array.from(container.shadowRoot.children);
	}
	return Array.from(container.children);
}

function appendCandidates(container: ParentNode, list: FocusableElement[]) {
	getComposedChildren(container).forEach((child) => {
		if (isFocusableCandidate(child)) {
			list.push(child);
		}
		appendCandidates(child, list);
	});
}

function appendMatchingElements(container: ParentNode, selector: string, list: HTMLElement[]) {
	getComposedChildren(container).forEach((child) => {
		if (isHTMLElement(child) && child.matches(selector)) {
			list.push(child);
		}
		appendMatchingElements(child, selector, list);
	});
}

/** Whether the element can take focus by Tab. */
export function isTabbable(element: Element | null): boolean {
	return isFocusableElement(element) && getTabIndex(element) >= 0;
}

/** The focusable elements in `container`, in document order, across shadow roots. */
export function focusable(container: Element): FocusableElement[] {
	const candidates: FocusableElement[] = [];
	appendCandidates(container, candidates);
	return candidates.filter(isFocusableElement);
}

/** The elements in `container` Tab moves through, in document order, one per radio group. */
export function tabbable(container: Element): FocusableElement[] {
	const candidates = focusable(container);
	return candidates.filter(
		(element) => getTabIndex(element) >= 0 && isTabbableRadio(element, candidates),
	);
}

function getTabbableIn(container: HTMLElement, dir: 1 | -1): FocusableElement | undefined {
	const list = tabbable(container);
	const len = list.length;
	if (len === 0) {
		return undefined;
	}
	const active = activeElement(ownerDocument(container)) as FocusableElement;
	const index = list.indexOf(active);
	const nextIndex = index === -1 ? (dir === 1 ? 0 : len - 1) : index + dir;
	return list[nextIndex];
}

/** The tabbable element after the focused one in the document, else `origin`. */
export function getNextTabbable(origin: Element | null): FocusableElement | null {
	return getTabbableIn(ownerDocument(origin).body, 1) || (origin as FocusableElement | null);
}

/** The tabbable element before the focused one in the document, else `origin`. */
export function getPreviousTabbable(origin: Element | null): FocusableElement | null {
	return getTabbableIn(ownerDocument(origin).body, -1) || (origin as FocusableElement | null);
}

/** The tabbable element next to `origin` in `direction`, skipping `exclude`'s subtree. */
export function getTabbableNearElement(
	origin: Element | null,
	direction: 1 | -1,
	exclude?: Element | null,
): FocusableElement | null {
	if (!origin) {
		return null;
	}
	const list: FocusableElement[] = [];
	appendCandidates(ownerDocument(origin).body, list);
	const index = list.indexOf(origin as FocusableElement);
	if (index === -1) {
		return null;
	}
	const candidates = list.filter(isFocusableElement);
	for (let offset = 1; offset < list.length; offset += 1) {
		const element = list[(index + direction * offset + list.length) % list.length];
		if (
			element &&
			!contains(exclude, element) &&
			isTabbable(element) &&
			isTabbableRadio(element, candidates)
		) {
			return element;
		}
	}
	return list[index] ?? null;
}

/** Whether focus moved from outside `container` (or the event's current target). */
export function isOutsideEvent(event: FocusEvent, container?: Element): boolean {
	const containerElement = container || (event.currentTarget as Element);
	const relatedTarget = elementOf(event.relatedTarget);
	return !relatedTarget || !contains(containerElement, relatedTarget);
}

/** Takes the tabbable elements in `container` out of the tab order, keeping their tab index. */
export function disableFocusInside(container: HTMLElement): void {
	tabbable(container).forEach((element) => {
		element.dataset.tabindex = element.getAttribute("tabindex") || "";
		element.setAttribute("tabindex", "-1");
	});
}

/** Gives the elements `disableFocusInside` took out their tab index back. */
export function enableFocusInside(container: HTMLElement): void {
	const elements: HTMLElement[] = [];
	appendMatchingElements(container, "[data-tabindex]", elements);
	elements.forEach((element) => {
		const tabindex = element.dataset.tabindex;
		delete element.dataset.tabindex;
		if (tabindex) {
			element.setAttribute("tabindex", tabindex);
		} else {
			element.removeAttribute("tabindex");
		}
	});
}
