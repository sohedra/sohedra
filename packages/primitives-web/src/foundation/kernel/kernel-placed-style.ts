// A style element the parts place where they are, once per document or shadow root, for rules an
// inline style can't hold (pseudo-elements, `@supports`).
import type { Attachment } from "svelte/attachments";

import type { CSPSettings } from "./kernel-csp.js";
import { isShadowRoot, ownerDocument } from "./kernel-dom.js";

/** A style placed once per document or shadow root, marked by its attribute. */
export interface PlacedStyle {
	/** The marker attribute that tells this style element apart, also on a server-rendered copy. */
	readonly attribute: string;
	/** The style's rules, which a server render also writes into the document's head. */
	readonly css: string;
}

// The styles placed in each container, by marker, with how many elements use each.
const placed = new WeakMap<Node, Map<string, { style: Element; count: number }>>();

/**
 * Puts `style` where the element is (its shadow root, or its document's head), once per place,
 * with the CSP nonce. It leaves with the last element using it. Left out when the CSP settings
 * disable style elements.
 */
export function attachPlacedStyle(csp: CSPSettings, style: PlacedStyle): Attachment<Element> {
	return (node) => {
		if (csp.disableStyleElements) {
			return;
		}
		const doc = ownerDocument(node);
		const root = node.getRootNode();
		const container = isShadowRoot(root) ? root : doc.head;
		let styles = placed.get(container);
		if (!styles) {
			styles = new Map();
			placed.set(container, styles);
		}
		let entry = styles.get(style.attribute);
		if (!entry) {
			// A style the server rendered into the head is adopted rather than doubled.
			let element = container.querySelector(`style[${style.attribute}]`);
			if (!element) {
				element = doc.createElement("style");
				element.setAttribute(style.attribute, "");
				if (csp.nonce) {
					element.setAttribute("nonce", csp.nonce);
				}
				element.textContent = style.css;
				container.appendChild(element);
			}
			entry = { style: element, count: 0 };
			styles.set(style.attribute, entry);
		}
		const current = entry;
		const currentStyles = styles;
		current.count += 1;
		return () => {
			current.count -= 1;
			if (current.count === 0) {
				current.style.remove();
				currentStyles.delete(style.attribute);
				if (currentStyles.size === 0) {
					placed.delete(container);
				}
			}
		};
	};
}
