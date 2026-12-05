// The style that hides an element's native scrollbar, for a list or a scroll area that scrolls by
// other means.
import type { Attachment } from "svelte/attachments";

import type { CSPSettings } from "./kernel-csp.js";
import { isShadowRoot, ownerDocument } from "./kernel-dom.js";

/** The class that hides an element's native scrollbar while it scrolls by other means. */
export const DISABLE_SCROLLBAR_CLASS_NAME = "sohedra-disable-scrollbar";

/** The marker on the one style element per document or shadow root. */
export const DISABLE_SCROLLBAR_ATTRIBUTE = "data-sohedra-disable-scrollbar";

/** The style's rules, which a server render also writes into the document's head. */
export const DISABLE_SCROLLBAR_CSS = `.${DISABLE_SCROLLBAR_CLASS_NAME}{scrollbar-width:none}.${DISABLE_SCROLLBAR_CLASS_NAME}::-webkit-scrollbar{display:none}`;

// The style placed in each container, with how many elements use it.
const placed = new WeakMap<Node, { style: Element; count: number }>();

/**
 * Puts the style that hides an element's native scrollbar where the element is (its shadow root, or
 * its document's head), once per place, with the CSP nonce. It leaves with the last element using
 * it. Left out when the CSP settings disable style elements.
 */
export function attachDisableScrollbarStyle(csp: CSPSettings): Attachment<Element> {
	return (node) => {
		if (csp.disableStyleElements) {
			return;
		}
		const doc = ownerDocument(node);
		const root = node.getRootNode();
		const container = isShadowRoot(root) ? root : doc.head;
		let entry = placed.get(container);
		if (!entry) {
			// A style the server rendered into the head is adopted rather than doubled.
			let style = container.querySelector(`style[${DISABLE_SCROLLBAR_ATTRIBUTE}]`);
			if (!style) {
				style = doc.createElement("style");
				style.setAttribute(DISABLE_SCROLLBAR_ATTRIBUTE, "");
				if (csp.nonce) {
					style.setAttribute("nonce", csp.nonce);
				}
				style.textContent = DISABLE_SCROLLBAR_CSS;
				container.appendChild(style);
			}
			entry = { style, count: 0 };
			placed.set(container, entry);
		}
		const current = entry;
		current.count += 1;
		return () => {
			current.count -= 1;
			if (current.count === 0) {
				current.style.remove();
				placed.delete(container);
			}
		};
	};
}
