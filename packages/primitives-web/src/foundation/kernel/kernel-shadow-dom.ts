import { isDocument, isElement, isNode, isShadowRoot } from "./kernel-dom.js";

/**
 * Finds the closest matching element in the composed tree, crossing slots and shadow roots.
 * `:scope` is not supported.
 */
export function closest(node: Node | null | undefined, selector: string): Element | null {
	let current = node;
	while (current) {
		if (isElement(current) && current.matches(selector)) {
			return current;
		}
		current =
			(current as Element).assignedSlot ??
			current.parentNode ??
			(isShadowRoot(current) ? current.host : null);
	}
	return null;
}

/**
 * The closest element matching `selector` from `node` up, as {@link closest} finds it, when it
 * sits inside `boundary`; `null` when it is `boundary` itself or outside it.
 */
export function closestWithin(
	node: Node | null | undefined,
	selector: string,
	boundary: Element,
): Element | null {
	const match = closest(node, selector);
	return match !== boundary && contains(boundary, match) ? match : null;
}

/** The focused element, looking into open shadow roots. */
export function activeElement(doc: Document): Element | null {
	let element = doc.activeElement;
	while (element?.shadowRoot?.activeElement != null) {
		element = element.shadowRoot.activeElement;
	}
	return element;
}

/** Whether `parent` contains `child`, also across shadow roots. */
export function contains(parent?: Element | null, child?: Element | null): boolean {
	if (!parent || !child) {
		return false;
	}
	if (parent.contains(child)) {
		return true;
	}
	if (isShadowRoot(child.getRootNode?.())) {
		let next: Node | null = child;
		while (next) {
			if (parent === next) {
				return true;
			}
			next = next.parentNode || (next as unknown as ShadowRoot).host || null;
		}
	}
	return false;
}

/** The event's innermost target, across shadow roots (`target` once dispatch is over). */
export function getTarget(event: Event): EventTarget | null {
	return event.composedPath()[0] ?? event.target;
}

/**
 * The element `target` is or sits in: the target, or a text node's parent element. `null` for a
 * document, a window or no target, which `contains`, `closest` and `matches` must not get.
 */
export function elementOf(target: EventTarget | null): Element | null {
	if (isElement(target)) {
		return target;
	}
	return isNode(target) ? target.parentElement : null;
}

/** The element the event's innermost target is or sits in (see {@link elementOf}). */
export function getTargetElement(event: Event): Element | null {
	return elementOf(getTarget(event));
}

/**
 * The document or shadow root `node` is in, or `null` while it is outside any document: then its
 * root node is the top of its detached tree.
 */
export function treeRoot(node: Node): Document | ShadowRoot | null {
	const root = node.getRootNode();
	return isDocument(root) || isShadowRoot(root) ? root : null;
}

/** Looks `id` up from `from`'s shadow root outwards, then in its document. */
export function getElementByIdFrom(from: Element, id: string): HTMLElement | null {
	let root = from.getRootNode();
	while (isShadowRoot(root)) {
		const element = root.getElementById(id);
		if (element) {
			return element;
		}
		root = root.host.getRootNode();
	}
	return (from.ownerDocument ?? document).getElementById(id);
}
