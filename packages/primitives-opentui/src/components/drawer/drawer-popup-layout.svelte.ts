// Drawer.Popup's layout in the terminal: its height, the viewport its snap points are measured in,
// and the rows a snap point moves it by.
import type { Renderable } from "@opentui/core";
import type { DrawerStore } from "@sohedra/primitives-core/drawer";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { type OpenTUITypes, type Props, usePlatform } from "../../foundation/kernel/index.js";
import type { DrawerPopupLayout, DrawerSwipe } from "./drawer-types.js";

/** What `rem` snap points count: a row, a terminal's only font size. */
const ROOT_FONT_SIZE = 1;

/** Boundary: the Viewport and the Popup are boxes, or what a `render` snippet put in their place. */
const boxOf = (element: OpenTUIElement | null) =>
	(element?.renderable ?? null) as Renderable | null;

/** Drawer.Popup's measurements and its place, moved by `swipe`. Call it once while the Popup starts. */
export function useDrawerPopupLayout(
	drawer: DrawerStore<OpenTUITypes>,
	swipe: DrawerSwipe,
): DrawerPopupLayout {
	const renderer = useRenderer();
	const { scheduler } = usePlatform();
	const { popup } = drawer.dialog;
	let isMeasured = $state(false);

	// The popup's and the viewport's heights, kept in step while the popup is mounted: OpenTUI knows
	// them once it laid them out, and tells of each change.
	$effect(() => {
		const box = boxOf(popup.popupElement);
		if (!popup.mounted || !box) {
			drawer.stack.clearPopupHeight();
			isMeasured = false;
			return;
		}
		// The Viewport is as high as the screen, also before it is laid out.
		const measure = () => {
			drawer.stack.measurePopup(box.height);
			drawer.measureViewport(renderer.height, ROOT_FONT_SIZE);
		};
		const sources = [box, renderer];
		for (const source of sources) {
			source.on("resize", measure);
		}
		// A frame starts before its layout, so the next one knows the size: a popup that was hidden still
		// tells an old one.
		let cancel = scheduler.frame(() => {
			cancel = scheduler.frame(() => {
				measure();
				isMeasured = true;
			});
		});
		return () => {
			cancel();
			for (const source of sources) {
				source.off("resize", measure);
			}
		};
	});

	const after = $derived.by((): Props => {
		const { x, y } = swipe.movement;
		// Without snap points the app may have moved the popup itself, which the mouse alone overrides.
		const across = x === 0 ? undefined : { translateX: x };
		if (!drawer.hasSnapPoints) {
			return { ...across, ...(y !== 0 && { translateY: y }) };
		}
		// Until it is measured, the popup is laid out but not drawn.
		const unseen = isMeasured ? undefined : { opacity: 0 };
		return { ...across, translateY: Math.round(drawer.snapPointOffset) + y, ...unseen };
	});

	return {
		get after() {
			return after;
		},
	};
}
