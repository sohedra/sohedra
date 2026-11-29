// Opening a popup while its trigger has keyboard focus, on the web: the trigger's focus and blur,
// with where focus came from and went, forwarded to the focus opening in core.
import { FocusOpenStore } from "@sohedra/primitives-core/foundation/focus";
import type { OpenChangeDetails, PopupView } from "@sohedra/primitives-core/foundation/popup";
import { on } from "svelte/events";

import { isInsideEnabledTrigger } from "../hover/index.js";
import {
	activeElement,
	contains,
	getTarget,
	isElement,
	isHTMLElement,
	ownerDocument,
	ownerWindow,
	type Props,
	TYPEABLE_SELECTOR,
	userAgent,
	type WebTypes,
} from "../kernel/index.js";
import { FOCUS_GUARD_ATTRIBUTE } from "./focus-guard.js";
import { FOCUS_GUARD_TYPE_ATTRIBUTE } from "./focus-markers.js";

/** What a trigger's opening on focus reads, from its options function. */
export interface FocusOpenOptions {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: PopupView<WebTypes>;
	/** Whether focus on the trigger opens the popup. */
	readonly enabled: boolean;
	/** Waits this long after focus before opening, in ms. */
	readonly delay?: number | undefined;
}

/** What `useFocusOpen` returns. */
export interface FocusOpen {
	/** For the trigger element: its focus handlers (`focusin`/`focusout`, which bubble). */
	readonly props: Props;
}

// Safari doesn't match `:focus-visible` when focus came from outside the document.
// @workaround safari-focus-visible-from-outside kind=browser-bug delete-when="Safari matches :focus-visible for focus that came from outside the document"
const isMacSafari = userAgent.os.mac && userAgent.engine.webkit;

function matchesFocusVisible(element: Element): boolean {
	try {
		return element.matches(":focus-visible");
	} catch {
		// An engine without `:focus-visible` throws: every focus counts as visible there.
		return true;
	}
}

/**
 * Opens a popup while its trigger has keyboard focus: forwards the trigger's focus and blur, with
 * where focus came from and went, to core's focus opening. `options` is read whenever needed; its
 * `popup` is the one the trigger reads now. Call once while the trigger initialises.
 */
export function useFocusOpen(options: () => FocusOpenOptions): FocusOpen {
	const popup = $derived(options().popup);
	const enabled = $derived(options().enabled);
	const focus = new FocusOpenStore<WebTypes>(() => ({ delay: options().delay }), {
		popup: () => popup,
	});

	// Whether the last input was the keyboard (Mac Safari): bookkeeping nothing renders.
	let keyboardModality = true;

	function onFocus(event: FocusEvent) {
		if (!enabled) {
			return;
		}
		const trigger = event.currentTarget as Element;
		const target = getTarget(event);
		let visible = true;
		if (isElement(target)) {
			visible =
				isMacSafari && !event.relatedTarget
					? keyboardModality || (isHTMLElement(target) && target.matches(TYPEABLE_SELECTOR))
					: matchesFocusVisible(target);
		}
		focus.focus(event, {
			trigger,
			visible,
			fromOtherTrigger: isInsideEnabledTrigger(event.relatedTarget, popup.triggers),
		});
	}

	function onBlur(event: FocusEvent) {
		if (!enabled) {
			return;
		}
		const relatedTarget = event.relatedTarget;
		// A non-modal popup's outside guard: focus moves into the popup right after.
		const toFocusGuard =
			isElement(relatedTarget) &&
			relatedTarget.hasAttribute(FOCUS_GUARD_ATTRIBUTE) &&
			relatedTarget.getAttribute(FOCUS_GUARD_TYPE_ATTRIBUTE) === "outside";
		focus.blur(event, () => {
			const anchor = popup.anchorElement;
			const active = activeElement(ownerDocument(anchor));
			return {
				leftPage: !relatedTarget && active === anchor,
				// `relatedTarget` is only the shadow host of focus inside a shadow root: read the
				// active element instead.
				inside:
					contains(popup.positionerElement, active) || contains(anchor, active) || toFocusGuard,
				intoTrigger: isInsideEnabledTrigger(relatedTarget ?? active, popup.triggers),
			};
		});
	}

	// The window's blur, and on Mac Safari the last input's kind, while focus can open the popup.
	$effect(() => {
		if (!enabled) {
			return;
		}
		const view = popup;
		const win = ownerWindow(view.anchorElement);
		const onWindowBlur = () => {
			const anchor = view.anchorElement;
			focus.windowBlurred(isHTMLElement(anchor) && anchor === activeElement(ownerDocument(anchor)));
		};
		const offs = [on(win, "blur", onWindowBlur)];
		if (isMacSafari) {
			offs.push(
				on(win, "keydown", () => (keyboardModality = true), { capture: true }),
				on(win, "pointerdown", () => (keyboardModality = false), { capture: true }),
			);
		}
		return () => {
			for (const off of offs) {
				off();
			}
		};
	});

	// The popup's open changes, which block reopening on focus after a press or Escape.
	$effect(() => {
		if (!enabled) {
			return;
		}
		const view = popup;
		const onOpenChange = (details: OpenChangeDetails<WebTypes>) => focus.openChanged(details);
		view.events.on("openchange", onOpenChange);
		return () => view.events.off("openchange", onOpenChange);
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
