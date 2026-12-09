// A combobox list's scroll on the web: a typed query starts the list from the top.
import { findScrollableAncestor } from "../../foundation/gesture/index.js";
import { closest, isHTMLElement, ownerDocument } from "../../foundation/kernel/index.js";

/**
 * Scrolls the list's nearest vertical scroll container back to the top after a typed query: the
 * list or an ancestor inside `popup` (inside a `role="dialog"` ancestor, for an inline list), so
 * a surrounding page or dialog keeps its scroll.
 */
export function resetListScroll(list: Element, popup: Element | null): void {
	const root =
		popup?.parentElement ??
		(closest(list, '[role="dialog"]') as HTMLElement | null) ??
		ownerDocument(list).documentElement;
	const scroller = findScrollableAncestor(list.firstElementChild ?? list, root, "vertical");
	if (isHTMLElement(scroller)) {
		scroller.scrollTop = 0;
	}
}
