// A popup Root's work on the web: the deps its store is built from (its id, the popup tree, the
// platform), and, while mounted, unmounting a closed popup after its exit animations and listening
// for Escape and outside presses while it is open.
import {
	isNestedInPopup,
	type PopupStoreDeps,
	type PopupView,
} from "@sohedra/primitives-core/foundation/popup";
import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";

import { type DismissRootFixed, useDismissRoot } from "../dismiss/index.js";
import { fallbackEvent, webPlatform, type WebTypes } from "../kernel/index.js";
import { PopupNodeContext, PopupTreeContext } from "../popup-base/index.js";
import { PopupDialogContext } from "./popup-context.js";
import { usePopupUnmount } from "./popup-unmount.svelte.js";

/** What `usePopupRootDeps` gives a popup store: every dep but the `open` binding. */
export type PopupRootDeps = Omit<PopupStoreDeps<WebTypes>, "open">;

/**
 * What every popup store is given from around its Root: its id, the popup tree, the platform and
 * the event of a handle's change. With `tree: "join"` (the default) a Root nested in a popup joins
 * its tree and the outermost creates one; `"own"` always creates one; `"none"` gives the popup no
 * tree (a tooltip), so popups nested in it join the enclosing one. Call once while the Root
 * initialises: it reads and sets the tree's context.
 */
export function usePopupRootDeps(
	defaultPopupId: string,
	fixed: { readonly tree?: "join" | "own" | "none" | undefined } = {},
): PopupRootDeps {
	const enclosing = PopupTreeContext.getOr(null);
	let tree: PopupTree<WebTypes> | null = null;
	if (fixed.tree !== "none") {
		tree = fixed.tree === "own" || enclosing === null ? new PopupTree<WebTypes>() : enclosing;
	}
	if (tree) {
		PopupTreeContext.set(tree);
	}
	return {
		defaultPopupId,
		tree,
		nested: isNestedInPopup(PopupNodeContext.getOr(null), PopupDialogContext.getOr(null)),
		platform: webPlatform,
		imperativeEvent: fallbackEvent,
	};
}

/**
 * A popup Root's work around its store: unmounts a closed popup after its exit animations unless
 * `preventUnmountOnClose()` was called, and listens for Escape and outside presses while open.
 * `fixed.dismissible` is the kind's own test of an outside press (see `useDismissRoot`). Call once
 * while the Root initialises, after it built and connected its store.
 */
export function usePopupRoot(store: PopupView<WebTypes>, fixed: DismissRootFixed = {}): void {
	usePopupUnmount(store);

	// Escape and outside presses, through the document listeners of the store's dismissal.
	useDismissRoot(store, fixed);
}
