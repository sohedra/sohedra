import type { MouseEvent } from "@opentui/core";
import {
	type HoverPopupView,
	PopupHover,
	type PopupHoverProps,
} from "@sohedra/primitives-core/foundation/hover";
import { elementOf } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

import { isMouseOver, type OpenTUITypes, usePlatform } from "../kernel/index.js";
import { isPopupTrigger } from "../popup-base/index.js";
import { boxOf } from "./hover-cells.js";
import { isInsideEnabledTrigger } from "./hover-trigger.svelte.js";

/** Calls `handler` with each mouse event `name` that reaches `element`, until the returned stop. */
function listen(element: OpenTUIElement, name: string, handler: (event: MouseEvent) => void) {
	// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
	return on(element as never, name, handler as never);
}

/**
 * The popup side of a popup's hover: keeps a hover-opened popup open while the mouse is on it, and
 * closes it when the mouse leaves. Call it while the Popup part starts.
 */
export function useHoverPopup(
	popup: HoverPopupView<OpenTUITypes>,
	options: () => PopupHoverProps,
): void {
	const { scheduler } = usePlatform();
	const hover = new PopupHover<OpenTUITypes>(options, { popup, scheduler });
	const enabled = $derived(options().enabled);

	// The mouse on, off and pressing in the popup's positioned box, while that keeps the popup open.
	$effect(() => {
		const positioner = popup.positionerElement;
		const box = boxOf(positioner);
		if (!enabled || !positioner || !box) return;
		let isInside = false;

		function onMouseOver() {
			if (isInside) return;
			isInside = true;
			hover.enter();
		}
		function onMouseOut(event: MouseEvent) {
			if (!isInside || isMouseOver(event, box!)) return;
			isInside = false;
			const children = popup.tree?.children(popup.nodeId, { includeClosed: true }) ?? [];
			hover.leave(event, {
				enabledTrigger: isInsideEnabledTrigger(event, popup.triggers),
				descendant: children.some(({ context }) => {
					const child = boxOf(context?.positionerElement ?? null);
					return child !== null && isMouseOver(event, child);
				}),
			});
		}
		function onMouseDown(event: MouseEvent) {
			let opensPopup = false;
			for (let at = event.target; at && at !== box; at = at.parent) {
				const element = elementOf(at);
				if (element && isPopupTrigger(element)) {
					opensPopup = true;
				}
			}
			hover.pressInside(opensPopup, opensPopup);
		}

		const offs = [
			listen(positioner, "MouseOver", onMouseOver),
			listen(positioner, "MouseOut", onMouseOut),
			listen(positioner, "MouseDown", onMouseDown),
		];
		return () => {
			for (const off of offs) {
				off();
			}
			hover.stop();
		};
	});
}
