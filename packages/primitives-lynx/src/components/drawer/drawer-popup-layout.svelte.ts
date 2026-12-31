// Drawer.Popup's layout on Lynx: its height, the viewport its snap points are measured in, and its CSS
// variables.
import type { DrawerStore } from "@sohedra/primitives-core/drawer";
import type { LynxLayoutChangeEvent } from "@sohedra/svelte-lynx";

import { keepLayout, layout, type LynxTypes, page } from "../../foundation/kernel/index.js";
import { DrawerPopupCssVariables } from "./drawer-attributes.js";
import type { DrawerPopupLayout } from "./drawer-types.js";

/** What `rem` snap points count: a page's usual font size, as Lynx tells none. */
const ROOT_FONT_SIZE = 16;

/** Drawer.Popup's measurements and CSS variables. Call it once while the Popup starts. */
export function useDrawerPopupLayout(drawer: DrawerStore<LynxTypes>): DrawerPopupLayout {
	const { popup } = drawer.dialog;
	/** The height snap points are measured in: the Viewport's, else the page's. */
	const viewportHeight = $derived(
		drawer.viewportElement ? (layout.get(drawer.viewportElement)?.height ?? null) : page.height,
	);
	const isWaiting = $derived(
		popup.open &&
			drawer.hasSnapPoints &&
			(drawer.stack.popupHeight === 0 || viewportHeight === null),
	);

	// The snap points follow the viewport's height.
	$effect.pre(() => {
		if (drawer.hasSnapPoints && viewportHeight !== null) {
			drawer.measureViewport(viewportHeight, ROOT_FONT_SIZE);
		}
	});
	// A popup that is gone has no height until Lynx tells it again.
	$effect.pre(() => {
		if (!popup.mounted) {
			drawer.stack.clearPopupHeight();
		}
	});

	const style = $derived.by(() => {
		const { stack, dialog, popupHeightVar, snapPointOffset } = drawer;
		const parts = [
			`${DrawerPopupCssVariables.nestedDrawers}: ${dialog.nestedOpenDrawerCount}`,
			`${DrawerPopupCssVariables.snapPointOffset}: ${snapPointOffset}px`,
		];
		if (popupHeightVar !== null) {
			parts.push(`${DrawerPopupCssVariables.height}: ${popupHeightVar}px`);
		}
		if (stack.frontmostHeight) {
			parts.push(`${DrawerPopupCssVariables.frontmostHeight}: ${stack.frontmostHeight}px`);
		}
		return parts.join("; ");
	});

	return {
		get isWaiting() {
			return isWaiting;
		},
		get style() {
			return style;
		},
		onlayoutchange(event: LynxLayoutChangeEvent) {
			keepLayout(event);
			if (popup.mounted) {
				drawer.stack.measurePopup(event.detail.height);
			}
		},
	};
}
