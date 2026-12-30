import type { KeyEvent, MouseEvent } from "@opentui/core";
import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

import { claimPageEscape, closeOnPageEscape } from "./dismiss-escape.js";
import type { DismissRootFixed, DismissRootView } from "./dismiss-types.js";

/** Calls `handler` with each press that reaches `element`, until the returned stop. */
function onPress(element: OpenTUIElement, handler: (event: MouseEvent) => void): () => void {
	// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
	return on(element as never, "MouseDown", handler as never);
}

/**
 * The Root's side of dismissal: while the popup is open, the app's listeners that see Escape and
 * every press, and tell the popup's dismissal where each landed. A press bubbles from the box it
 * landed on to the renderer's root; one on a cell no box covers reaches nothing. An app key
 * listener added before the popup opened hears Escape first, and stopping it keeps the popup open.
 * `fixed.dismissible` is the kind's own test of a press. Call it once, while the Root initialises.
 */
export function useDismissRoot(popup: DismissRootView, fixed: DismissRootFixed = {}): void {
	const renderer = useRenderer();
	// Boundary: an app that `render` started has its root element.
	const root = elementOf(renderer.root)!;
	const enabled = $derived(popup.dismiss.enabled);

	// While open, every popup claims Escape before any answers it, and every
	// press reaches the dismissal at the root, as one whole press.
	$effect(() => {
		if (!popup.open || !enabled) return;
		const claimEscape = (key: KeyEvent) => claimPageEscape(popup, key);
		const answerEscape = (key: KeyEvent) =>
			closeOnPageEscape(popup, key, elementOf(renderer.currentFocusedRenderable));
		renderer.keyInput.prependListener("keypress", claimEscape);
		renderer.keyInput.on("keypress", answerEscape);
		const offPress = onPress(root, (event) =>
			popup.dismiss.wholePress(
				{
					event,
					eventType: "click",
					target: elementOf(event.target),
					pressBacked: true,
					ignored: false,
					dismissible: fixed.dismissible?.(event),
				},
				"mouse",
			),
		);
		return () => {
			renderer.keyInput.off("keypress", claimEscape);
			renderer.keyInput.off("keypress", answerEscape);
			offPress();
		};
	});

	// A press in the popup is claimed on its way up, so the popups below it don't take it as
	// outside them.
	$effect(() => {
		const element = popup.popupElement;
		if (!popup.open || !element) return;
		return onPress(element, (event) => popup.dismiss.claimPress(event, elementOf(event.target)));
	});
}
