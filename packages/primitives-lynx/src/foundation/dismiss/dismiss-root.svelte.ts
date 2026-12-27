import { page, type LynxTouchEvent } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { sameTap } from "../kernel/index.js";
import { closeRequests } from "./dismiss-close-request.js";
import type { DismissRootFixed, DismissRootView } from "./dismiss-types.js";

/**
 * The Root's side of dismissal: while the popup is open, tells its dismissal of every tap on the
 * page and of every close request. `fixed.dismissible` is the kind's own test of a press. Call it once, while the Root initialises.
 */
export function useDismissRoot(popup: DismissRootView, fixed: DismissRootFixed = {}): void {
	const enabled = $derived(popup.dismiss.enabled);

	/** The tap on its way, and whether it landed in the popup, or where the kind says it doesn't dismiss. */
	let seen: { readonly tap: object; readonly isOwn: boolean } | null = null;
	function claimTap(event: LynxTouchEvent) {
		const isOwn =
			popup.popupElement?.contains(event.target) || fixed.dismissible?.(event) === false;
		seen = { tap: sameTap(event), isOwn };
		popup.dismiss.claimPress(sameTap(event), event.target);
	}

	// While open, every tap on the page reaches its dismissal at the page's root: claimed on the way
	// down, so a nested popup claims it first, and decided on the way up as one whole press.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const offClaim = on(page, "tap", claimTap, { capture: true });
		const offPress = on(page, "tap", (event: LynxTouchEvent) => {
			const tap = sameTap(event);
			// A phone has drawn by now what the tap changed. One that wasn't seen on its way down opened the
			// popup, and what one landed on may be gone.
			if (seen?.tap !== tap) return;
			popup.dismiss.wholePress(
				{
					event: tap,
					eventType: "click",
					target: event.target,
					pressBacked: true,
					ignored: false,
					dismissible: !seen.isOwn,
				},
				"touch",
			);
		});
		return () => {
			offClaim();
			offPress();
		};
	});

	// While open, the popup answers a close request as the web's answers Escape.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const offClaim = closeRequests.on("claim", (event) => popup.dismiss.claimEscape(event));
		const offAnswer = closeRequests.on("answer", (event) => popup.dismiss.pageEscape(event));
		return () => {
			offClaim();
			offAnswer();
		};
	});
}
