import { untrack } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import { on } from "svelte/events";

import { FOCUS_GUARD_TYPE_ATTRIBUTE, focusGuardProps } from "../focus/index.js";
import {
	attachmentProps,
	attachRef,
	disableFocusInside,
	enableFocusInside,
	getNextTabbable,
	getPreviousTabbable,
	isOutsideEvent,
} from "../kernel/index.js";
import { PortalContext } from "./portal-context.js";
import { movePortalNode, type PortalMove, type PortalOptions } from "./portal-move.svelte.js";
import { PortalStore } from "./portal-store.svelte.js";

/** A portal that also manages focus across it, for a popup that takes focus. */
export interface FocusPortal extends PortalMove {
	/** Whether the two guards around the portal element render (an open non-modal popup). */
	readonly guarded: boolean;
	/** Spread on a `<span>` right before the portal element. It holds an attachment. */
	readonly guardBefore: HTMLAttributes<HTMLSpanElement>;
	/** Spread on a `<span>` right after the portal element. It holds an attachment. */
	readonly guardAfter: HTMLAttributes<HTMLSpanElement>;
}

/** `clip-path` hidden, out of the layout, for the `aria-owns` owner span. */
export const ownerVisuallyHidden = "clip-path: inset(50%); position: fixed; top: 0; left: 0";

/**
 * A portal that manages focus across it: it gives the focus manager its state, keeps a non-modal
 * popup's content out of the tab order until focus enters it, and has that popup's two outside
 * guards. Popups inside portal into its element. Call during the Portal part's init.
 */
export function useFocusPortal(options: () => PortalOptions): FocusPortal {
	const parent = PortalContext.getOr(null);
	const portal = new PortalStore();
	PortalContext.set(portal);
	const moved = movePortalNode(options, portal, parent);

	// Only the flags count, since a trigger change replaces the focus manager's state while the
	// popup stays open.
	const modal = $derived(portal.focusManagerState?.modal === true);
	const open = $derived(portal.focusManagerState?.open === true);
	const guarded = $derived.by(() => {
		const state = portal.focusManagerState;
		return !!state && !state.modal && state.open && !!portal.portalNode;
	});

	// Whether the portal's content is out of the tab order.
	let focusInsideDisabled = false;

	// Inside a non-modal portal, content is tabbable only once focus entered it.
	$effect(() => {
		const node = portal.portalNode;
		if (!node || modal) {
			return;
		}
		const onFocus = (event: FocusEvent) => {
			if (!isOutsideEvent(event)) {
				return;
			}
			// Focus can enter with no related target, as when a popup in a sibling portal returns it
			// after its focused element was removed.
			if (event.type === "focusin") {
				if (focusInsideDisabled) {
					enableFocusInside(node);
					focusInsideDisabled = false;
				}
			} else if (event.relatedTarget) {
				disableFocusInside(node);
				focusInsideDisabled = true;
			}
		};
		const offs = [
			on(node, "focusin", onFocus, { capture: true }),
			on(node, "focusout", onFocus, { capture: true }),
		];
		return () => {
			for (const off of offs) {
				off();
			}
		};
	});

	// Reopening restores tabbability before the focus manager's initial focus.
	$effect(() => {
		const node = portal.portalNode;
		if (!node || !open || !focusInsideDisabled) {
			return;
		}
		untrack(() => {
			enableFocusInside(node);
			focusInsideDisabled = false;
		});
	});

	return {
		get container() {
			return moved.container;
		},
		get guarded() {
			return guarded;
		},
		props: moved.props,
		guardBefore: {
			...focusGuardProps(
				(event) => {
					const node = portal.portalNode;
					if (node && isOutsideEvent(event, node)) {
						portal.guardBeforeInside?.focus();
					} else {
						getPreviousTabbable(portal.focusManagerState?.anchorElement ?? null)?.focus();
					}
				},
				{ [FOCUS_GUARD_TYPE_ATTRIBUTE]: "outside" },
			),
			...attachmentProps(
				attachRef<HTMLElement>((element) => portal.setGuardBeforeOutside(element)),
			),
		},
		guardAfter: {
			...focusGuardProps(
				(event) => {
					const node = portal.portalNode;
					if (node && isOutsideEvent(event, node)) {
						portal.guardAfterInside?.focus();
					} else {
						const state = portal.focusManagerState;
						getNextTabbable(state?.anchorElement ?? null)?.focus();
						if (state?.closeOnFocusOut) {
							state.onOpenChange(false, event);
						}
					}
				},
				{ [FOCUS_GUARD_TYPE_ATTRIBUTE]: "outside" },
			),
			...attachmentProps(attachRef<HTMLElement>((element) => portal.setGuardAfterOutside(element))),
		},
	};
}
