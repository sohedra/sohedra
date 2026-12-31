import { isNestedInPopup, type PopupView } from "@sohedra/primitives-core/foundation/popup";
import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";

import { type DismissRootFixed, useDismissRoot } from "../dismiss/index.js";
import { type OpenTUITypes, usePlatform } from "../kernel/index.js";
import { PopupNodeContext, PopupTreeContext } from "../popup-base/index.js";
import { PopupDialogContext } from "./popup-context.js";
import type { PopupRootDeps } from "./popup-types.js";
import { usePopupUnmount } from "./popup-unmount.svelte.js";

/**
 * What every popup store is given from around its Root: its id, the popup tree, which the outermost
 * Root creates and those nested in a popup join, and the platform. A kind that is no node of a tree (a
 * tooltip) says so with `fixed.tree`. Call once while the Root initialises: it reads and sets the
 * tree's context.
 */
export function usePopupRootDeps(
	defaultPopupId: string,
	fixed: { readonly tree?: "join" | "none" | undefined } = {},
): PopupRootDeps {
	const joins = fixed.tree !== "none";
	const tree = joins ? (PopupTreeContext.getOr(null) ?? new PopupTree<OpenTUITypes>()) : null;
	if (tree) {
		PopupTreeContext.set(tree);
	}
	return {
		defaultPopupId,
		tree,
		nested: isNestedInPopup(PopupNodeContext.getOr(null), PopupDialogContext.getOr(null)),
		platform: usePlatform(),
	};
}

/**
 * A popup Root's work around its store: unmounts a closed popup unless `preventUnmountOnClose()` was
 * called, and hears what closes an open one.
 * `fixed.dismissible` is the kind's own test of a press outside it. Call once while the Root initialises, after it built
 * and connected its store.
 */
export function usePopupRoot(popup: PopupView<OpenTUITypes>, fixed: DismissRootFixed = {}): void {
	usePopupUnmount(popup);
	useDismissRoot(popup, fixed);
}
