import type { Renderable } from "@opentui/core";
import type { DialogStore } from "@sohedra/primitives-core/dialog";
import { useRenderer } from "@sohedra/svelte-opentui";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/**
 * Whether a dialog's popup lies right in its Portal, with no Viewport or box around it: out of the layout, or
 * the Portal's box is as large and keeps the mouse from the page where an offset moved the popup away.
 */
export function useLiesInPortal(dialog: DialogStore<unknown, OpenTUITypes>): () => boolean {
	const { root } = useRenderer();
	return () => {
		// Boundary: the Popup is a box, or what a `render` snippet put in its place.
		const box = dialog.popup.popupElement?.renderable as Renderable | null | undefined;
		return box?.parent?.parent === root;
	};
}
