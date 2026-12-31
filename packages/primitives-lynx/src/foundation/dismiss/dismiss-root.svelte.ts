import {
	page,
	type LynxElement,
	type LynxEvent,
	type LynxKeyEvent,
	type LynxTouchEvent,
} from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { isKeyTaken, isPhone, lynxPlatform, sameEvent } from "../kernel/index.js";
import { closeRequests } from "./dismiss-close-request.js";
import type { DismissRootFixed, DismissRootView } from "./dismiss-types.js";

/** The open popups that hear Escape and close requests. */
const listening = new Set<DismissRootView>();

/**
 * An Escape, or a close request: the highest open popup answers it. Once that lets it on
 * (`allowPropagation()`), the one around it does: for a key, the one with `focused` in it, as on the web.
 */
function answerEscape(
	popup: DismissRootView,
	event: LynxEvent,
	focused?: LynxElement | null,
): void {
	const around = popup.tree?.ancestors(popup.nodeId) ?? [];
	let outcome = popup.dismiss.pageEscape(event);
	// One that lets every Escape on leaves those around it to answer by themselves.
	if (popup.dismissBubbles.escapeKey) return;
	for (const { id } of around) {
		if (!outcome || outcome.stopPropagation) return;
		const next = [...listening].find(({ nodeId }) => nodeId === id);
		const popupElement = next?.popupElement ?? null;
		if (focused !== undefined && !lynxPlatform.tree.contains(popupElement, focused)) continue;
		outcome = next?.dismiss.escape(event) ?? null;
	}
}

/**
 * The Root's side of dismissal: while the popup is open, tells its dismissal of every tap on the
 * page, of every close request and of a desktop's Escape. `fixed.dismissible` is the kind's own test of a press. Call it once, while the Root initialises.
 */
export function useDismissRoot(popup: DismissRootView, fixed: DismissRootFixed = {}): void {
	const enabled = $derived(popup.dismiss.enabled);

	/** The tap on its way, and whether it landed in the popup, or where the kind says it doesn't dismiss. */
	let seen: { readonly tap: object; readonly isOwn: boolean } | null = null;
	function claimTap(event: LynxTouchEvent) {
		const isOwn =
			popup.popupElement?.contains(event.target) || fixed.dismissible?.(event) === false;
		seen = { tap: sameEvent(event), isOwn };
		popup.dismiss.claimPress(sameEvent(event), event.target);
	}

	// While open, every tap on the page reaches its dismissal at the page's root: claimed on the way
	// down, so a nested popup claims it first, and decided on the way up as one whole press.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const offClaim = on(page, "tap", claimTap, { capture: true });
		const offPress = on(page, "tap", (event: LynxTouchEvent) => {
			const tap = sameEvent(event);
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
		listening.add(popup);
		const offClaim = closeRequests.on("claim", (event) => popup.dismiss.claimEscape(event));
		const offAnswer = closeRequests.on("answer", (event) => answerEscape(popup, event));
		return () => {
			listening.delete(popup);
			offClaim();
			offAnswer();
		};
	});

	// A phone sends the page no key.
	if (isPhone()) return;
	// While open, every popup claims an Escape before any answers it, whatever has the focus.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const claim = (event: LynxKeyEvent) => {
			if (event.key === "Escape") {
				popup.dismiss.claimEscape(sameEvent(event));
			}
		};
		const answer = (event: LynxKeyEvent) => {
			if (event.key !== "Escape" || isKeyTaken(event)) return;
			answerEscape(popup, sameEvent(event), event.target);
		};
		const offClaim = on(page, "keydown", claim, { capture: true });
		const offAnswer = on(page, "keydown", answer);
		return () => {
			offClaim();
			offAnswer();
		};
	});
}
