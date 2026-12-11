// Marks everything outside an open popup, reference-counted so nested popups compose: the inert
// marker that outside-press dismissal reads, and `aria-hidden` for a popup that hides the rest.
// The approach follows aria-hidden (https://github.com/theKashey/aria-hidden, MIT).

import { getNodeName, isShadowRoot, ownerDocument, pageShared } from "../kernel/index.js";
import { INERT_MARKER } from "../popup-base/index.js";
import type {
	Undo,
	AttributeLocks,
	MarkLocks,
	MarkedAttribute,
	MarkOthersOptions,
} from "./focus-types.js";

const MARK_LOCKS_KEY = "sohedra.mark-others.v2";

function createAttributeLocks(): AttributeLocks {
	return { counts: new WeakMap(), uncontrolled: new WeakSet() };
}

function createMarkLocks(): MarkLocks {
	return {
		ariaHidden: createAttributeLocks(),
		marker: createAttributeLocks(),
		count: 0,
	};
}

const ARIA_HIDDEN: MarkedAttribute = {
	name: "aria-hidden",
	value: "true",
	isSet(element) {
		const value = element.getAttribute("aria-hidden");
		return value !== null && value !== "false";
	},
};
const MARKER: MarkedAttribute = {
	name: INERT_MARKER,
	value: "",
	isSet: (element) => element.hasAttribute(INERT_MARKER),
};

/**
 * Takes a lock on `attribute` for `element`: the first lock sets it, unless it was set already
 * (by the app, or by a copy that keeps its own locks), which no release then removes.
 */
function lock(element: Element, attribute: MarkedAttribute, locks: AttributeLocks): void {
	const count = (locks.counts.get(element) ?? 0) + 1;
	locks.counts.set(element, count);
	if (!attribute.isSet(element)) {
		element.setAttribute(attribute.name, attribute.value);
	} else if (count === 1) {
		locks.uncontrolled.add(element);
	}
}

/** Releases a lock {@link lock} took: the last release removes what the first lock set. */
function release(element: Element, attribute: MarkedAttribute, locks: AttributeLocks): void {
	const count = (locks.counts.get(element) ?? 0) - 1;
	locks.counts.set(element, count);
	if (!count) {
		if (!locks.uncontrolled.has(element)) {
			element.removeAttribute(attribute.name);
		}
		locks.uncontrolled.delete(element);
	}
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
 * Marks every element outside `avoidElements` (with `aria-hidden` when asked, and with the
 * inert marker), reference-counted so nested popups compose. Returns the undo.
 */
export function markOthers(avoidElements: Element[], options: MarkOthersOptions = {}): Undo {
	const { ariaHidden = false, mark = true } = options;
	const doc = ownerDocument(avoidElements[0] ?? null);
	const locks = pageShared(doc, MARK_LOCKS_KEY, createMarkLocks);
	const body = doc.body;
	const avoid = correctElements(body, avoidElements);
	const taken: [Element, MarkedAttribute, AttributeLocks][] = [];
	const take = (element: Element, attribute: MarkedAttribute, attributeLocks: AttributeLocks) => {
		lock(element, attribute, attributeLocks);
		taken.push([element, attribute, attributeLocks]);
	};

	if (ariaHidden) {
		const ariaLive = correctElements(
			body,
			Array.from(body.querySelectorAll('[aria-live]:not([aria-live="off" i])')),
		);
		const control = avoid.concat(ariaLive);
		collectOutsideElements(body, buildKeepSet(control), new Set(control)).forEach((node) => {
			take(node, ARIA_HIDDEN, locks.ariaHidden);
		});
	}
	if (mark) {
		collectOutsideElements(body, buildKeepSet(avoid), new Set(avoid)).forEach((node) => {
			take(node, MARKER, locks.marker);
		});
	}
	locks.count += 1;

	return () => {
		for (const [element, attribute, attributeLocks] of taken) {
			release(element, attribute, attributeLocks);
		}
		locks.count -= 1;
		if (!locks.count) {
			Object.assign(locks, createMarkLocks());
		}
	};
}
