import { isNestedInPopup, type PopupView } from "@sohedra/primitives-core/foundation/popup";
import { PopupTree } from "@sohedra/primitives-core/foundation/popup-base";

import { useDismissRoot } from "../dismiss/index.js";
import { type OpenTUITypes, usePlatform } from "../kernel/index.js";
import { PopupNodeContext, PopupTreeContext } from "../popup-base/index.js";
import type { PopupRootDeps } from "./popup-types.js";
import { usePopupUnmount } from "./popup-unmount.svelte.js";

/**
 * What every popup store is given from around its Root: its id, the popup tree, which the outermost
 * Root creates and those nested in a popup join, and the platform. Call once while the Root
 * initialises: it reads and sets the tree's context.
 */
export function usePopupRootDeps(defaultPopupId: string): PopupRootDeps {
	const tree = PopupTreeContext.getOr(null) ?? new PopupTree<OpenTUITypes>();
	PopupTreeContext.set(tree);
	return {
		defaultPopupId,
		tree,
		nested: isNestedInPopup(PopupNodeContext.getOr(null), null),
		platform: usePlatform(),
	};
}

/**
 * A popup Root's work around its store: unmounts a closed popup unless `preventUnmountOnClose()` was
 * called, and hears what closes an open one. Call once while the Root initialises, after it built
 * and connected its store.
 */
export function usePopupRoot(popup: PopupView<OpenTUITypes>): void {
	usePopupUnmount(popup);
	useDismissRoot(popup);
}
