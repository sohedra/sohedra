// Opening a popup while its trigger has keyboard focus, on the web: the trigger's focus and blur,
// and the window's blur, forwarded to the focus opening in core.
import { FocusOpening } from "@sohedra/primitives-core/foundation/focus";
import type { OpenChangeDetails } from "@sohedra/primitives-core/foundation/kernel";
import { on } from "svelte/events";

import { isInsideEnabledTrigger } from "../hover/index.js";
import { ownerWindow, webPlatform, type WebTypes } from "../kernel/index.js";
import type { FocusOpenOptions, FocusOpen } from "./focus-types.js";

/**
 * Opens a popup while its trigger has keyboard focus: forwards the trigger's focus and blur, with
 * where focus came from and went, to core's focus opening. `options` is read whenever needed; its
 * `popup` is the one the trigger reads now. Call once while the trigger initialises.
 */
export function useFocusOpen(options: () => FocusOpenOptions): FocusOpen {
	const popup = $derived(options().popup);
	const enabled = $derived(options().enabled);
	const focus = new FocusOpening<WebTypes>(() => ({ delay: options().delay }), {
		popup: () => popup,
		platform: webPlatform,
	});
	focus.connect();

	function onFocus(event: FocusEvent) {
		if (!enabled) {
			return;
		}
		focus.focus(event, {
			trigger: event.currentTarget as Element,
			fromOtherTrigger: isInsideEnabledTrigger(event.relatedTarget, popup.triggers),
		});
	}

	function onBlur(event: FocusEvent) {
		if (!enabled) {
			return;
		}
		focus.blur(event, (element) => isInsideEnabledTrigger(element, popup.triggers));
	}

	// The window's blur, while focus can open the popup.
	$effect(() => {
		if (!enabled) {
			return;
		}
		return on(ownerWindow(popup.anchorElement), "blur", () => focus.windowBlurred());
	});

	// The popup's open changes, which block reopening on focus after a press or Escape.
	$effect(() => {
		if (!enabled) {
			return;
		}
		return popup.events.on("openchange", (details: OpenChangeDetails<WebTypes>) =>
			focus.openChanged(details),
		);
	});

	// A pending open or close never outlives the trigger.
	$effect(() => focus.stop);

	return {
		props: {
			onmouseleave: () => focus.pointerLeft(),
			onfocusin: onFocus,
			onfocusout: onBlur,
		},
	};
}
