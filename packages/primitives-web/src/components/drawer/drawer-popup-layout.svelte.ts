// Drawer.Popup's layout on the web: its height and the viewport its snap points are measured in,
// its CSS variables, and a nested drawer's swipe progress, written every frame.
import type { DrawerStore } from "@sohedra/primitives-core/drawer";
import { error } from "@sohedra/primitives-core/foundation/kernel";
import { DEV } from "esm-env";
import { untrack } from "svelte";

import {
	attachmentProps,
	getComputedStyle,
	ownerDocument,
	type Props,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { DrawerBackdropCssVariables, DrawerPopupCssVariables } from "./drawer-attributes.js";
import { registerSwipeVariables } from "./drawer-popup-variables.js";

/** What `useDrawerPopupLayout` returns. */
export interface DrawerPopupLayout {
	/** For the popup element: the attachment that writes a nested drawer's swipe progress. */
	readonly props: Props;
	/** The popup's CSS variables. */
	readonly style: string;
}

/**
 * Drawer.Popup's measurements and CSS variables. `fixed.inViewport` says whether the Popup is in
 * a Drawer.Viewport, which runs its swipe. Call once while the Popup initialises.
 */
export function useDrawerPopupLayout(
	drawer: DrawerStore<WebTypes>,
	fixed: { readonly inViewport: boolean },
): DrawerPopupLayout {
	const dialog = drawer.dialog;

	// The swipe's own variables (movement, progress) start at rest: the swipe writes them onto the
	// element every frame.
	const style = $derived.by(() => {
		const parts = [
			`${DrawerPopupCssVariables.swipeMovementX}: 0px`,
			`${DrawerPopupCssVariables.swipeMovementY}: 0px`,
			`${DrawerBackdropCssVariables.swipeProgress}: 0`,
			`${DrawerPopupCssVariables.nestedDrawers}: ${dialog.nestedOpenDrawerCount}`,
		];
		if (drawer.popupHeightVar !== null) {
			parts.push(`${DrawerPopupCssVariables.height}: ${drawer.popupHeightVar}px`);
		}
		parts.push(`${DrawerPopupCssVariables.snapPointOffset}: ${drawer.snapPointOffset}px`);
		if (drawer.stack.frontmostHeight) {
			parts.push(`${DrawerPopupCssVariables.frontmostHeight}: ${drawer.stack.frontmostHeight}px`);
		}
		parts.push(`${DrawerPopupCssVariables.swipeStrength}: ${drawer.popupSwipeStrength}`);
		return parts.join("; ");
	});

	// A nested drawer's swipe progress, written every frame onto the popup from the stack's frame
	// channel.
	function attachNestedProgress(element: HTMLElement) {
		const channel = drawer.stack.nestedSwipeProgress;
		const write = () =>
			element.style.setProperty(
				DrawerBackdropCssVariables.swipeProgress,
				channel.value > 0 ? `${channel.value}` : "0",
			);
		write();
		const unsubscribe = channel.subscribe(write);
		return () => {
			unsubscribe();
			element.style.setProperty(DrawerBackdropCssVariables.swipeProgress, "0");
		};
	}

	// The popup's height while mounted (measured again when a nested drawer opens), for the nested
	// stack and the snap points.
	$effect.pre(() => {
		const element = dialog.popup.popupElement as HTMLElement | null;
		// A nested drawer that opens or closes changes the popup's height.
		void dialog.nestedOpenDrawerCount;
		if (!dialog.popup.mounted) {
			drawer.stack.clearPopupHeight();
			return;
		}
		if (!element) {
			return;
		}
		registerSwipeVariables();
		const measure = () => drawer.stack.measurePopup(element.offsetHeight);
		untrack(measure);
		if (typeof ResizeObserver !== "function") {
			return;
		}
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	});
	// The viewport snap points are measured in (the Viewport, else the document's root element),
	// and the root font size `rem` snap points use.
	$effect.pre(() => {
		if (!drawer.hasSnapPoints) {
			return;
		}
		const viewport = drawer.viewportElement as HTMLElement | null;
		const html = ownerDocument(viewport ?? dialog.popup.popupElement).documentElement;
		const measure = () => {
			const fontSize = Number.parseFloat(getComputedStyle(html).fontSize);
			drawer.measureViewport(viewport ? viewport.offsetHeight : html.clientHeight, fontSize);
		};
		measure();
		if (!viewport || typeof ResizeObserver !== "function") {
			return;
		}
		const observer = new ResizeObserver(measure);
		observer.observe(viewport);
		return () => observer.disconnect();
	});
	if (DEV && !fixed.inViewport) {
		// In development, a Popup outside a Drawer.Viewport is reported once mounted: it has no swipe.
		$effect(() => {
			error(
				"<Drawer.Popup> expected to be rendered within <Drawer.Viewport>. Omitting the " +
					"viewport disables drawer swipe handling and touch scroll locking. Wrap " +
					"<Drawer.Popup> in <Drawer.Viewport>.",
			);
		});
	}

	return {
		props: attachmentProps(attachNestedProgress),
		get style() {
			return style;
		},
	};
}
