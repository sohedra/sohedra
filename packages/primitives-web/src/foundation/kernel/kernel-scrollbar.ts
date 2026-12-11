// The style that hides an element's native scrollbar, for a list or a scroll area that scrolls by
// other means.
import type { Attachment } from "svelte/attachments";

import type { CSPSettings } from "./kernel-csp.js";
import { attachPlacedStyle } from "./kernel-placed-style.js";
import type { PlacedStyle } from "./kernel-types.js";

/** The class that hides an element's native scrollbar while it scrolls by other means. */
export const DISABLE_SCROLLBAR_CLASS_NAME = "sohedra-disable-scrollbar";

/** The marker on the one style element per document or shadow root. */
export const DISABLE_SCROLLBAR_ATTRIBUTE = "data-sohedra-disable-scrollbar";

/**
 * The style that hides the scrollbar. `::-webkit-scrollbar` applies only where `scrollbar-width`
 * doesn't work: WebKit restyles the subtree of an element it styles whenever an inherited custom
 * property changes, such as a scroll area's overflow variables.
 */
export const DISABLE_SCROLLBAR_STYLE: PlacedStyle = {
	attribute: DISABLE_SCROLLBAR_ATTRIBUTE,
	css: `.${DISABLE_SCROLLBAR_CLASS_NAME}{scrollbar-width:none}@supports not (scrollbar-width:none){.${DISABLE_SCROLLBAR_CLASS_NAME}::-webkit-scrollbar{display:none}}`,
};

/** Puts the style that hides an element's native scrollbar where the element is (see `attachPlacedStyle`). */
export function attachDisableScrollbarStyle(csp: CSPSettings): Attachment<Element> {
	return attachPlacedStyle(csp, DISABLE_SCROLLBAR_STYLE);
}
