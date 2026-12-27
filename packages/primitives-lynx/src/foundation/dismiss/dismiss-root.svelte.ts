import type { DismissPopupView } from "@sohedra/primitives-core/foundation/dismiss";
import { page, type LynxTouchEvent } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { sameTap, type LynxTypes } from "../kernel/index.js";
import { closeRequests } from "./dismiss-close-request.js";
import type { DismissRootFixed } from "./dismiss-types.js";

/**
 * The Root's side of dismissal: while the popup is open, tells its dismissal of every tap on the
 * page and of every close request. `fixed.dismissible` is the kind's own test of a press. Call it once, while the Root initialises.
 */
export function useDismissRoot(
	popup: DismissPopupView<LynxTypes>,
	fixed: DismissRootFixed = {},
): void {
	const enabled = $derived(popup.dismiss.enabled);

	// While open, every tap on the page reaches its dismissal at the page's root: claimed on the way
	// down, so a nested popup claims it first, and decided on the way up as one whole press.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const offClaim = on(
			page,
			"tap",
			(event: LynxTouchEvent) => popup.dismiss.claimPress(sameTap(event), event.target),
			{ capture: true },
		);
		const offPress = on(page, "tap", (event: LynxTouchEvent) =>
			popup.dismiss.wholePress(
				{
					event: sameTap(event),
					eventType: "click",
					target: event.target,
					pressBacked: true,
					ignored: false,
					dismissible: fixed.dismissible?.(event),
				},
				"touch",
			),
		);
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
