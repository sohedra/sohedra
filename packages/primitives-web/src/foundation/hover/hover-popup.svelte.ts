import { HoverPopupInteraction } from "@sohedra/primitives-core/foundation/hover";
import type { HoverPopupView } from "@sohedra/primitives-core/foundation/hover";
import { flushSync } from "svelte";
import { on } from "svelte/events";

import {
	closestWithin,
	contains,
	getTargetElement,
	isElement,
	isInteractiveElement,
	type WebTypes,
} from "../kernel/index.js";
import { usePointerBlock } from "./hover-pointer-block.svelte.js";
import { isInsideEnabledTrigger } from "./hover-trigger.svelte.js";
import type { HoverPopupOptions } from "./hover-types.js";

/**
 * The popup side of a popup's hover: keeps a hover-opened popup open while the pointer is over
 * it, and closes it when the pointer leaves. Call once, while the Popup part initialises.
 *
 * `popup` is the popup's store; `options` returns the Popup's hover options as a plain object.
 */
export function useHoverPopup(
	popup: HoverPopupView<WebTypes>,
	options: () => HoverPopupOptions,
): void {
	const hover = new HoverPopupInteraction<WebTypes>(options, { popup, flush: flushSync });

	// Value-compared: the listeners are installed again only when this changes.
	const enabled = $derived(options().enabled);

	// The element the pointer enters and leaves as the popup.
	const floating = $derived(
		(options().floatingElement ?? popup.positionerElement) as HTMLElement | null,
	);

	// While a hover opened it, only the popup and its trigger take pointer input around it.
	usePointerBlock(popup, () => ({
		enabled,
		floating,
		scope: options().pointerBlockScope ?? null,
	}));

	// The pointer entering, leaving and pressing inside the popup's positioned element.
	$effect(() => {
		const positioner = floating;
		if (!enabled || !positioner) {
			return;
		}
		const tree = popup.tree;

		// Only the popup's own content counts: an interactive element around the popup is no press
		// inside it.
		const onInteractInside = (event: PointerEvent): void => {
			const target = getTargetElement(event);
			const interactive = isInteractiveElement(target, positioner);
			hover.pressInside(
				interactive,
				interactive && closestWithin(target, "[aria-haspopup]", positioner) !== null,
			);
		};

		function onMouseLeave(event: MouseEvent) {
			const relatedTarget = event.relatedTarget;
			hover.leave(event, {
				enabledTrigger: isInsideEnabledTrigger(relatedTarget, popup.triggers),
				descendant: Boolean(
					tree &&
					isElement(relatedTarget) &&
					tree
						.children(popup.nodeId, false)
						.some((node) => contains(node.context?.positionerElement, relatedTarget)),
				),
			});
		}

		const offs = [
			on(positioner, "mouseenter", () => hover.enter()),
			on(positioner, "mouseleave", onMouseLeave),
			on(positioner, "pointerdown", onInteractInside, { capture: true }),
		];
		return () => {
			for (const off of offs) {
				off();
			}
			hover.stop();
		};
	});
}
