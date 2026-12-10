import type {
	DrawerProviderStore,
	SwipeAreaMovement,
	DrawerStore,
} from "@sohedra/primitives-core/drawer";

import type { WebTypes } from "../../foundation/kernel/index.js";
import {
	DrawerBackdropCssVariables,
	DrawerPopupCssVariables,
	DrawerPopupDataAttributes,
} from "./drawer-attributes.js";

/**
 * The drawer Drawer.SwipeArea draws while it is swiped open, written straight onto elements:
 * the popup's swipe movement (its transition off), the backdrop's and the provider's progress.
 * `clear()` puts back what it changed.
 */
export class SwipeAreaStyles {
	readonly #store: DrawerStore<WebTypes>;
	readonly #provider: DrawerProviderStore | null;
	#popup: HTMLElement | null = null;
	#backdrop: HTMLElement | null = null;
	#popupTransition: string | null = null;
	/** Whether a movement is drawn. */
	applied = false;

	constructor(store: DrawerStore<WebTypes>, provider: DrawerProviderStore | null) {
		this.#store = store;
		this.#provider = provider;
	}

	/** Draws `movement` on the popup and its progress on the backdrop and the provider. */
	apply(popup: HTMLElement, movement: SwipeAreaMovement): void {
		popup.style.setProperty(DrawerPopupCssVariables.swipeMovementX, `${movement.x}px`);
		popup.style.setProperty(DrawerPopupCssVariables.swipeMovementY, `${movement.y}px`);
		popup.setAttribute(DrawerPopupDataAttributes.swiping, "");
		this.#popup = popup;
		this.#popupTransition ??= popup.style.transition;
		popup.style.transition = "none";
		const backdrop = this.#store.dialog.backdropElement as HTMLElement | null;
		const frontmostHeight = this.#store.stack.frontmostHeight;
		if (backdrop) {
			backdrop.setAttribute(DrawerPopupDataAttributes.swiping, "");
			this.#backdrop = backdrop;
			backdrop.style.setProperty(
				DrawerBackdropCssVariables.swipeProgress,
				`${movement.backdropProgress}`,
			);
			if (movement.openProgress > 0 && frontmostHeight > 0) {
				backdrop.style.setProperty(DrawerPopupCssVariables.height, `${frontmostHeight}px`);
			} else {
				backdrop.style.removeProperty(DrawerPopupCssVariables.height);
			}
		}
		this.#provider?.setVisualState({
			swipeProgress: movement.openProgress,
			frontmostHeight: movement.openProgress > 0 ? frontmostHeight : 0,
		});
		this.applied = true;
		this.#store.setSwipeAreaActive(true);
	}

	/** Removes the drawn movement and progress. */
	clear(): void {
		const popup = this.#popup;
		if (popup) {
			popup.style.removeProperty(DrawerPopupCssVariables.swipeMovementX);
			popup.style.removeProperty(DrawerPopupCssVariables.swipeMovementY);
			popup.removeAttribute(DrawerPopupDataAttributes.swiping);
			if (this.#popupTransition !== null) {
				popup.style.transition = this.#popupTransition;
			}
		}
		this.#popupTransition = null;
		const backdrop = this.#backdrop;
		if (backdrop) {
			backdrop.removeAttribute(DrawerPopupDataAttributes.swiping);
			backdrop.style.setProperty(DrawerBackdropCssVariables.swipeProgress, "0");
			backdrop.style.removeProperty(DrawerPopupCssVariables.height);
		}
		this.#provider?.setVisualState({ swipeProgress: 0, frontmostHeight: 0 });
		this.applied = false;
		this.#popup = null;
		this.#backdrop = null;
		this.#store.setSwipeAreaActive(false);
	}
}
