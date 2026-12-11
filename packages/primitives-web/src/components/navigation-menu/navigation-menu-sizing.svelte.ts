// The popup's size on the web while its content changes: fixed sizes the CSS transitions animate
// between, measured when the open value switches, the content mutates or the window resizes, then
// back to automatic once the animations end. The Positioner owns it, one transition at a time.
import type { NavigationMenuStore } from "@sohedra/primitives-core/navigation-menu";
import { untrack } from "svelte";
import { on } from "svelte/events";

import { ownerWindow, webScheduler, type WebTypes } from "../../foundation/kernel/index.js";
import { getCssDimensions } from "../../foundation/position/index.js";
import {
	TransitionStatusDataAttributes,
	waitForAnimations,
} from "../../foundation/presence/index.js";
import {
	NavigationMenuPopupCssVariables,
	NavigationMenuPositionerCssVariables,
} from "./navigation-menu-attributes.js";
import type { Size } from "./navigation-menu-types.js";

const { popupWidth, popupHeight } = NavigationMenuPopupCssVariables;
const { positionerWidth, positionerHeight } = NavigationMenuPositionerCssVariables;

const EMPTY_SIZE: Size = { width: 0, height: 0 };

function setPopupSize(popup: HTMLElement, width: number, height: number): void {
	popup.style.setProperty(popupWidth, `${width}px`);
	popup.style.setProperty(popupHeight, `${height}px`);
}

function setPositionerSize(positioner: HTMLElement, width: number, height: number): void {
	positioner.style.setProperty(positionerWidth, `${width}px`);
	positioner.style.setProperty(positionerHeight, `${height}px`);
}

function setSharedFixedSize(
	popup: HTMLElement,
	positioner: HTMLElement,
	width: number,
	height: number,
): void {
	setPopupSize(popup, width, height);
	setPositionerSize(positioner, width, height);
}

function setAutoSize(popup: HTMLElement): void {
	popup.style.setProperty(popupWidth, "auto");
	popup.style.setProperty(popupHeight, "auto");
}

function clearFixedSizes(popup: HTMLElement, positioner: HTMLElement): void {
	popup.style.removeProperty(popupWidth);
	popup.style.removeProperty(popupHeight);
	positioner.style.removeProperty(positionerWidth);
	positioner.style.removeProperty(positionerHeight);
}

function measureWithoutFixedSizes(popup: HTMLElement, positioner: HTMLElement): Size {
	clearFixedSizes(popup, positioner);
	return getCssDimensions(popup);
}

function hasFixedPopupSize(popup: HTMLElement): boolean {
	const width = popup.style.getPropertyValue(popupWidth);
	const height = popup.style.getPropertyValue(popupHeight);
	return width !== "" && width !== "auto" && height !== "" && height !== "auto";
}

/**
 * The size a transition starts from: the size on screen while one runs (the popup has fixed
 * sizes), else the size before the content was replaced, when it was.
 */
function currentSize(popup: HTMLElement, sizeBeforeContentChange: Size | null): Size {
	const canMeasure =
		hasFixedPopupSize(popup) ||
		sizeBeforeContentChange == null ||
		sizeBeforeContentChange.width === 0 ||
		sizeBeforeContentChange.height === 0;
	return canMeasure ? getCssDimensions(popup) : sizeBeforeContentChange;
}

/** One pending animation frame; requesting again replaces it. */
function frameRequest() {
	let cancelPending: (() => void) | undefined;
	const cancel = (): void => {
		cancelPending?.();
		cancelPending = undefined;
	};
	return {
		request(callback: () => void): void {
			cancel();
			cancelPending = webScheduler.frame(() => {
				cancelPending = undefined;
				callback();
			});
		},
		cancel,
	};
}

/**
 * Owns the popup's and the Positioner's size variables (`--popup-width/height`,
 * `--positioner-width/height`), so CSS can transition between panels: a new transition (a value
 * switch, a content mutation, a window resize or a close) cancels the previous one's pending work.
 * Measuring is a DOM fact, so this is wiring; call once during the Positioner's init.
 */
export function useNavigationMenuSizing(store: NavigationMenuStore<unknown, WebTypes>): void {
	// Local bookkeeping nothing renders. The size the popup last rendered, kept by a
	// ResizeObserver: once the content was replaced, it is the size to animate from.
	let renderedSize = EMPTY_SIZE;
	// The value whose content the popup was last sized for.
	let sizedValue: unknown = null;
	let autoSizeReset: AbortController | null = null;
	const sizeFrame = frameRequest();
	const mutationFrame = frameRequest();
	const resizeFrame = frameRequest();

	const popupElement = () => store.popup.popupElement as HTMLElement | null;
	const positionerElement = () => store.popup.positionerElement as HTMLElement | null;

	function cancelPendingWork() {
		sizeFrame.cancel();
		mutationFrame.cancel();
		autoSizeReset?.abort();
		autoSizeReset = null;
	}

	function scheduleAutoSizeReset(popup: HTMLElement) {
		const controller = new AbortController();
		autoSizeReset = controller;
		waitForAnimations(popup, { signal: controller.signal }, () => {
			autoSizeReset = null;
			setAutoSize(popup);
		});
	}

	// From the size the popup had to the size of the content it shows now.
	function transitionToContentSize(popup: HTMLElement, positioner: HTMLElement, from: Size) {
		cancelPendingWork();
		const measured = measureWithoutFixedSizes(popup, positioner);
		const target = {
			width: measured.width || renderedSize.width,
			height: measured.height || renderedSize.height,
		};
		const start = from.width === 0 || from.height === 0 ? target : from;
		setPopupSize(popup, start.width, start.height);
		setPositionerSize(positioner, target.width, target.height);
		sizeFrame.request(() => {
			setPopupSize(popup, target.width, target.height);
			scheduleAutoSizeReset(popup);
		});
	}

	// Content changed again mid-transition: continue from the size on screen.
	function transitionInterruptedMutation(popup: HTMLElement, positioner: HTMLElement, from: Size) {
		cancelPendingWork();
		if (from.width === 0 || from.height === 0) {
			return;
		}
		setSharedFixedSize(popup, positioner, from.width, from.height);
		mutationFrame.request(() => {
			mutationFrame.request(() => {
				const measured = measureWithoutFixedSizes(popup, positioner);
				const target = {
					width: measured.width || from.width,
					height: measured.height || from.height,
				};
				setSharedFixedSize(popup, positioner, from.width, from.height);
				sizeFrame.request(() => {
					setSharedFixedSize(popup, positioner, target.width, target.height);
					scheduleAutoSizeReset(popup);
				});
			});
		});
	}

	// The popup follows its content; the Positioner takes its current size.
	function syncToContentSize(popup: HTMLElement, positioner: HTMLElement) {
		cancelPendingWork();
		const measured = measureWithoutFixedSizes(popup, positioner);
		if (measured.width === 0 || measured.height === 0) {
			return;
		}
		renderedSize = measured;
		setAutoSize(popup);
		setPositionerSize(positioner, measured.width, measured.height);
	}

	// Lifetime work.

	// dom: an unmounted popup forgets its last size, and a kept-mounted one lets go of the size
	// its exit held, which the next opening would otherwise start from.
	$effect(() => {
		const popup = popupElement();
		const positioner = positionerElement();
		if (store.popup.mounted) {
			return;
		}
		renderedSize = EMPTY_SIZE;
		if (popup && positioner) {
			clearFixedSizes(popup, positioner);
		}
	});

	// dom: the popup's last rendered size.
	$effect(() => {
		const popup = popupElement();
		if (!popup || typeof ResizeObserver !== "function") {
			return;
		}
		const observer = new ResizeObserver(() => {
			renderedSize = { width: popup.offsetWidth, height: popup.offsetHeight };
		});
		observer.observe(popup);
		return () => observer.disconnect();
	});

	// dom: the popup takes its content's size when it opens, its value switches or its transition
	// settles. After the flush: the content moves into the Viewport in a later part's attachment.
	$effect(() => {
		const open = store.popup.open;
		const value = store.value;
		const popup = popupElement();
		const positioner = positionerElement();
		// A transition that settles measures again.
		void store.popup.transitionStatus;
		if (!open || !popup || !positioner) {
			sizedValue = null;
			return;
		}
		const contentReplaced = sizedValue != null && sizedValue !== value;
		sizedValue = value;
		return webScheduler.microtask(() => {
			transitionToContentSize(
				popup,
				positioner,
				currentSize(popup, contentReplaced ? renderedSize : null),
			);
		});
	});

	// dom: a closing popup keeps the size it had, so its exit transition doesn't jump; read from the
	// Positioner, since a popup in its exit render can measure 0.
	$effect(() => {
		const popup = popupElement();
		const positioner = positionerElement();
		if (store.popup.open || !popup || !positioner) {
			return;
		}
		untrack(() => {
			cancelPendingWork();
			const width = parseFloat(positioner.style.getPropertyValue(positionerWidth));
			const height = parseFloat(positioner.style.getPropertyValue(positionerHeight));
			if (width > 0 && height > 0) {
				setSharedFixedSize(popup, positioner, width, height);
			}
		});
	});

	// dom: a window resize re-measures the open popup.
	$effect(() => {
		const popup = popupElement();
		const positioner = positionerElement();
		if (!store.popup.open || !popup || !positioner) {
			return;
		}
		const offResize = on(ownerWindow(positioner), "resize", () =>
			resizeFrame.request(() => syncToContentSize(popup, positioner)),
		);
		return () => {
			resizeFrame.cancel();
			offResize();
		};
	});

	// dom: content that changes while open resizes the popup.
	$effect(() => {
		const content = store.currentContent as HTMLElement | null;
		const popup = popupElement();
		const positioner = positionerElement();
		if (!store.popup.open || !content || !popup || !positioner) {
			return;
		}
		if (typeof MutationObserver !== "function") {
			return;
		}
		const observer = new MutationObserver(() => {
			if (
				store.popup.transitionStatus === "starting" ||
				popup.hasAttribute(TransitionStatusDataAttributes.startingStyle)
			) {
				syncToContentSize(popup, positioner);
				return;
			}
			if (hasFixedPopupSize(popup)) {
				transitionInterruptedMutation(popup, positioner, {
					width: popup.offsetWidth || renderedSize.width,
					height: popup.offsetHeight || renderedSize.height,
				});
			} else {
				transitionToContentSize(popup, positioner, renderedSize);
			}
		});
		// A kept-mounted content switch toggles `hidden` instead of inserting nodes.
		observer.observe(content, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true,
			attributeFilter: ["hidden"],
		});
		return () => observer.disconnect();
	});

	// dom: no size work outlives the Positioner.
	$effect(() => () => {
		cancelPendingWork();
	});
}
