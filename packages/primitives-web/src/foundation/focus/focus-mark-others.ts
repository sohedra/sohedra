// Marks everything outside an open popup, reference-counted so nested popups compose: the inert
// marker that outside-press dismissal reads, and `aria-hidden` for a popup that hides the rest.
// The approach follows aria-hidden (https://github.com/theKashey/aria-hidden, MIT).

import { getNodeName, isShadowRoot, ownerDocument, pageShared } from "../kernel/index.js";
import { INERT_MARKER } from "./focus-markers.js";

type Undo = () => void;

/**
 * The counts every copy of the library on a page shares, so one copy's release never unhides what
 * another's lock still holds. Plain data: copies with the same key read and write it alike.
 */
interface MarkCounts {
	ariaHiddenCounterMap: WeakMap<Element, number>;
	/** Elements hidden before the first count, by the app: never unhidden. */
	uncontrolledElementsSet: WeakSet<Element>;
	markerCounterMap: WeakMap<Element, number>;
	/** Elements marked before the first count, by a copy that keeps its own: never unmarked. */
	uncontrolledMarkerSet: WeakSet<Element>;
	lockCount: number;
}

const MARK_COUNTS_KEY = "sohedra.mark-others.v1";

function createMarkCounts(): MarkCounts {
	return {
		ariaHiddenCounterMap: new WeakMap(),
		uncontrolledElementsSet: new WeakSet(),
		markerCounterMap: new WeakMap(),
		uncontrolledMarkerSet: new WeakSet(),
		lockCount: 0,
	};
}

interface MarkOthersOptions {
	/** Whether outside elements get `aria-hidden`. */
	ariaHidden?: boolean | undefined;
	/** Whether outside elements get the inert marker. */
	mark?: boolean | undefined;
}

function unwrapHost(node: Node | null): Element | null {
	if (!node) {
		return null;
	}
	return isShadowRoot(node) ? node.host : unwrapHost(node.parentNode);
}

function correctElements(parent: HTMLElement, targets: Element[]): Element[] {
	return targets
		.map((target) => {
			if (parent.contains(target)) {
				return target;
			}
			const corrected = unwrapHost(target);
			return parent.contains(corrected) ? corrected : null;
		})
		.filter((x): x is Element => x != null);
}

function buildKeepSet(targets: Element[]): Set<Node> {
	const keep = new Set<Node>();
	targets.forEach((target) => {
		let node: Node | null = target;
		while (node && !keep.has(node)) {
			keep.add(node);
			node = node.parentNode;
		}
	});
	return keep;
}

function collectOutsideElements(root: HTMLElement, keep: Set<Node>, stop: Set<Node>): Element[] {
	const outside: Element[] = [];
	const walk = (parent: Element | null) => {
		if (!parent || stop.has(parent)) {
			return;
		}
		Array.from(parent.children).forEach((node) => {
			if (getNodeName(node) === "script") {
				return;
			}
			if (keep.has(node)) {
				walk(node);
			} else {
				outside.push(node);
			}
		});
	};
	walk(root);
	return outside;
}

/**
 * Marks every element outside `avoidElements` (with `aria-hidden` when asked, and with the inert
 * marker), reference-counted so nested popups compose. Returns the undo.
 */
export function markOthers(avoidElements: Element[], options: MarkOthersOptions = {}): Undo {
	const { ariaHidden = false, mark = true } = options;
	const doc = ownerDocument(avoidElements[0] ?? null);
	const counts = pageShared(doc, MARK_COUNTS_KEY, createMarkCounts);
	const body = doc.body;
	const avoid = correctElements(body, avoidElements);
	const markerTargets = mark
		? collectOutsideElements(body, buildKeepSet(avoid), new Set(avoid))
		: [];
	const hiddenElements: Element[] = [];
	const markedElements: Element[] = [];

	if (ariaHidden) {
		const ariaLive = correctElements(body, Array.from(body.querySelectorAll("[aria-live]")));
		const control = avoid.concat(ariaLive);
		collectOutsideElements(body, buildKeepSet(control), new Set(control)).forEach((node) => {
			const attr = node.getAttribute("aria-hidden");
			const alreadyHidden = attr !== null && attr !== "false";
			const counter = (counts.ariaHiddenCounterMap.get(node) || 0) + 1;
			counts.ariaHiddenCounterMap.set(node, counter);
			hiddenElements.push(node);
			if (counter === 1 && alreadyHidden) {
				counts.uncontrolledElementsSet.add(node);
			}
			if (!alreadyHidden) {
				node.setAttribute("aria-hidden", "true");
			}
		});
	}

	markerTargets.forEach((node) => {
		const counter = (counts.markerCounterMap.get(node) || 0) + 1;
		counts.markerCounterMap.set(node, counter);
		markedElements.push(node);
		if (counter === 1) {
			if (node.hasAttribute(INERT_MARKER)) {
				counts.uncontrolledMarkerSet.add(node);
			} else {
				node.setAttribute(INERT_MARKER, "");
			}
		}
	});

	counts.lockCount += 1;

	return () => {
		hiddenElements.forEach((element) => {
			const counter = (counts.ariaHiddenCounterMap.get(element) || 0) - 1;
			counts.ariaHiddenCounterMap.set(element, counter);
			if (!counter) {
				if (!counts.uncontrolledElementsSet.has(element)) {
					element.removeAttribute("aria-hidden");
				}
				counts.uncontrolledElementsSet.delete(element);
			}
		});
		markedElements.forEach((element) => {
			const counter = (counts.markerCounterMap.get(element) || 0) - 1;
			counts.markerCounterMap.set(element, counter);
			if (!counter) {
				if (!counts.uncontrolledMarkerSet.has(element)) {
					element.removeAttribute(INERT_MARKER);
				}
				counts.uncontrolledMarkerSet.delete(element);
			}
		});
		counts.lockCount -= 1;
		if (!counts.lockCount) {
			Object.assign(counts, createMarkCounts());
		}
	};
}
