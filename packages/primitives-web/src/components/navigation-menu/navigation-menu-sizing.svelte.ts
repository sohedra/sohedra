// The popup's size on the web while its content changes: fixed sizes the CSS transitions animate
// between, measured around an activation, a content mutation and a window resize, then back to
// automatic once the animations end. One per trigger; the active one does the work.
import type {
	NavigationMenuStore,
	NavigationMenuTriggerStore,
} from "@sohedra/primitives-core/navigation-menu";
import { untrack } from "svelte";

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
import type { NavigationMenuSizeReset } from "./navigation-menu-context.js";

const { popupWidth, popupHeight } = NavigationMenuPopupCssVariables;
const { positionerWidth, positionerHeight } = NavigationMenuPositionerCssVariables;

/** Fixes the popup's and the Positioner's size variables to one size. */
export function setSharedFixedSize(
	popup: HTMLElement,
	positioner: HTMLElement,
	width: number,
	height: number,
): void {
	popup.style.setProperty(popupWidth, `${width}px`);
	popup.style.setProperty(popupHeight, `${height}px`);
	positioner.style.setProperty(positionerWidth, `${width}px`);
	positioner.style.setProperty(positionerHeight, `${height}px`);
}

function setAutoSizes(popup: HTMLElement): void {
	popup.style.setProperty(popupWidth, "auto");
	popup.style.setProperty(popupHeight, "auto");
}

function clearFixedSizes(popup: HTMLElement, positioner: HTMLElement): void {
	popup.style.removeProperty(popupWidth);
	popup.style.removeProperty(popupHeight);
	positioner.style.removeProperty(positionerWidth);
	positioner.style.removeProperty(positionerHeight);
}

function setSizes(
	popup: HTMLElement,
	positioner: HTMLElement,
	popupSize: { width: number; height: number },
	positionerSize: { width: number; height: number },
): void {
	popup.style.setProperty(popupWidth, `${popupSize.width}px`);
	popup.style.setProperty(popupHeight, `${popupSize.height}px`);
	positioner.style.setProperty(positionerWidth, `${positionerSize.width}px`);
	positioner.style.setProperty(positionerHeight, `${positionerSize.height}px`);
}

interface Size {
	width: number;
	height: number;
}

const DEFAULT_SIZE: Size = { width: 0, height: 0 };

/** One pending animation frame; requesting again replaces it (the original's `useAnimationFrame`). */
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
 * The popup's size while a trigger's item is the open one (the original's trigger sizing): the popup
 * and the Positioner are fixed at the size they had and moved to the new content's measured size
 * on the next frame, so CSS can transition `--popup-width/height` and
 * `--positioner-width/height`, then let go once the popup's animations finish. Content that
 * changes while open, and window resizes, do the same. Measuring is a DOM fact, so this is
 * wiring; call once during the trigger's init.
 */
export function useNavigationMenuSizing(
	store: NavigationMenuStore<unknown, WebTypes>,
	trigger: NavigationMenuTriggerStore<WebTypes>,
	reset: NavigationMenuSizeReset,
) {
	// Local bookkeeping nothing renders.
	let prevSize = DEFAULT_SIZE;
	let skipAutoSizeSync = false;
	const mutationFrame = frameRequest();
	const resizeFrame = frameRequest();
	const sizeFrame = frameRequest();

	const isActive = () => untrack(() => trigger.isActiveItem);

	function cancelAutoSizeReset(force = false) {
		if (!force && reset.owner !== untrack(() => trigger.itemValue)) {
			return;
		}
		reset.controller?.abort();
		reset.controller = null;
		reset.owner = null;
	}

	function scheduleAutoSizeReset(popup: HTMLElement) {
		cancelAutoSizeReset(true);
		const controller = new AbortController();
		reset.controller = controller;
		reset.owner = untrack(() => trigger.itemValue);
		waitForAnimations(popup, { signal: controller.signal }, () => {
			reset.controller = null;
			reset.owner = null;
			setAutoSizes(popup);
		});
	}

	// From the size the popup had to the size of the content it shows now.
	function handleValueChange(popup: HTMLElement, positioner: HTMLElement, current: Size) {
		cancelAutoSizeReset(true);
		clearFixedSizes(popup, positioner);
		const { width, height } = getCssDimensions(popup);
		const measured = {
			width: width || prevSize.width,
			height: height || prevSize.height,
		};
		const from = current.width === 0 || current.height === 0 ? measured : current;
		setSizes(popup, positioner, from, measured);
		sizeFrame.request(() => {
			if (!isActive()) {
				return;
			}
			popup.style.setProperty(popupWidth, `${measured.width}px`);
			popup.style.setProperty(popupHeight, `${measured.height}px`);
			scheduleAutoSizeReset(popup);
		});
	}

	// Content changed again mid-transition: continue from the size on screen.
	function handleInterruptedMutationResize(
		popup: HTMLElement,
		positioner: HTMLElement,
		current: Size,
	) {
		sizeFrame.cancel();
		mutationFrame.cancel();
		cancelAutoSizeReset(true);
		if (current.width === 0 || current.height === 0) {
			return;
		}
		setSharedFixedSize(popup, positioner, current.width, current.height);
		mutationFrame.request(() => {
			mutationFrame.request(() => {
				clearFixedSizes(popup, positioner);
				const { width, height } = getCssDimensions(popup);
				const measured = {
					width: width || current.width,
					height: height || current.height,
				};
				setSharedFixedSize(popup, positioner, current.width, current.height);
				sizeFrame.request(() => {
					if (!isActive()) {
						return;
					}
					setSharedFixedSize(popup, positioner, measured.width, measured.height);
					scheduleAutoSizeReset(popup);
				});
			});
		});
	}

	// The popup follows its content; the Positioner takes its current size.
	function syncCurrentSize(popup: HTMLElement, positioner: HTMLElement) {
		sizeFrame.cancel();
		cancelAutoSizeReset(true);
		clearFixedSizes(popup, positioner);
		const { width, height } = getCssDimensions(popup);
		if (width === 0 || height === 0) {
			return;
		}
		prevSize = { width, height };
		setAutoSizes(popup);
		positioner.style.setProperty(positionerWidth, `${width}px`);
		positioner.style.setProperty(positionerHeight, `${height}px`);
	}

	// Where a content change starts from: the size on screen while a size transition runs.
	function getMutationBaseline(popup: HTMLElement): {
		size: Size;
		syncPositioner: boolean;
	} {
		const width = popup.style.getPropertyValue(popupWidth);
		const height = popup.style.getPropertyValue(popupHeight);
		const isResizing = width !== "" && width !== "auto" && height !== "" && height !== "auto";
		if (!isResizing) {
			return { size: prevSize, syncPositioner: false };
		}
		return {
			size: {
				width: popup.offsetWidth || prevSize.width,
				height: popup.offsetHeight || prevSize.height,
			},
			syncPositioner: true,
		};
	}

	/**
	 * Around an activation (a hover, press or key on the trigger): measures the popup's size before
	 * the switch, and moves it to the new content's size after.
	 */
	function aroundActivation(event: Event, activate: () => void): void {
		const popup = store.popup.popupElement as HTMLElement | null;
		const positioner = store.popup.positionerElement as HTMLElement | null;
		if (!popup || !positioner) {
			activate();
			return;
		}
		const current = getCssDimensions(popup);
		const value = store.value;
		const shouldSkipAutoSizeSync =
			value != null &&
			value !== trigger.itemValue &&
			(event.type === "click" || trigger.pointerType !== "touch");
		activate();
		if (shouldSkipAutoSizeSync) {
			skipAutoSizeSync = true;
		}
		handleValueChange(popup, positioner, current);
	}

	// Lifetime work.

	// dom: an item that stops being the open one drops its pending resizes.
	$effect(() => {
		if (trigger.isActiveItem) {
			return;
		}
		untrack(() => {
			mutationFrame.cancel();
			sizeFrame.cancel();
			cancelAutoSizeReset();
		});
	});

	// dom: a closed menu drops every pending resize.
	$effect(() => {
		if (store.popup.open) {
			return;
		}
		untrack(() => {
			mutationFrame.cancel();
			resizeFrame.cancel();
			sizeFrame.cancel();
			cancelAutoSizeReset(true);
			skipAutoSizeSync = false;
		});
	});

	// dom: an unmounted popup forgets its last size.
	$effect(() => {
		if (!store.popup.mounted) {
			prevSize = DEFAULT_SIZE;
		}
	});

	// dom: the popup's last rendered size, for a measurement that reads 0.
	$effect(() => {
		const popup = store.popup.popupElement as HTMLElement | null;
		if (!popup || typeof ResizeObserver !== "function") {
			return;
		}
		const observer = new ResizeObserver(() => {
			prevSize = { width: popup.offsetWidth, height: popup.offsetHeight };
		});
		observer.observe(popup);
		return () => observer.disconnect();
	});

	// dom: a window resize re-measures the open item's popup.
	$effect(() => {
		const popup = store.popup.popupElement as HTMLElement | null;
		const positioner = store.popup.positionerElement as HTMLElement | null;
		if (!store.popup.open || !trigger.isActiveItem || !popup || !positioner) {
			return;
		}
		const win = ownerWindow(positioner);
		const onResize = () => resizeFrame.request(() => syncCurrentSize(popup, positioner));
		win.addEventListener("resize", onResize);
		return () => {
			resizeFrame.cancel();
			win.removeEventListener("resize", onResize);
		};
	});

	// dom: content that changes while open resizes the popup.
	$effect(() => {
		const content = store.currentContent as HTMLElement | null;
		const popup = store.popup.popupElement as HTMLElement | null;
		const positioner = store.popup.positionerElement as HTMLElement | null;
		if (!content || !popup || !positioner || !trigger.isActiveItem) {
			return;
		}
		if (typeof MutationObserver !== "function") {
			return;
		}
		const observer = new MutationObserver(() => {
			if (
				untrack(() => store.popup.transitionStatus) === "starting" ||
				popup.hasAttribute(TransitionStatusDataAttributes.startingStyle)
			) {
				syncCurrentSize(popup, positioner);
				return;
			}
			const { size, syncPositioner } = getMutationBaseline(popup);
			if (syncPositioner) {
				handleInterruptedMutationResize(popup, positioner, size);
				return;
			}
			handleValueChange(popup, positioner, size);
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

	// dom: the open item's popup takes its content's size when it opens or settles. After the
	// flush: the content moves into the Viewport in an attachment of a later part.
	$effect(() => {
		const open = store.popup.open;
		const popup = store.popup.popupElement as HTMLElement | null;
		const positioner = store.popup.positionerElement as HTMLElement | null;
		// A transition that settles measures again.
		void store.popup.transitionStatus;
		return webScheduler.microtask(() => {
			if (!isActive() || !open || !popup || !positioner) {
				return;
			}
			if (skipAutoSizeSync) {
				skipAutoSizeSync = false;
				return;
			}
			handleValueChange(popup, positioner, getCssDimensions(popup));
		});
	});

	return { aroundActivation };
}
