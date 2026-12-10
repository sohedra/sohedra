// The focus guards around the popup's place in the tab order: the trigger's outside pair and the
// Viewport's inside pair move focus between the trigger and the popup, which is portalled away.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { NavigationMenuStore } from "@sohedra/primitives-core/navigation-menu";
import { flushSync } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import { focusGuardProps } from "../../foundation/focus/index.js";
import {
	attachmentProps,
	attachRef,
	contains,
	createChangeEventDetails,
	getNextTabbable,
	getPreviousTabbable,
	getTabbableNearElement,
	isOutsideEvent,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import type { NavigationMenuGuards } from "./navigation-menu-context.js";

type GuardProps = HTMLAttributes<HTMLSpanElement>;
type Store = NavigationMenuStore<unknown, WebTypes>;

function floatingOf(store: Store): HTMLElement | null {
	return store.floatingElement as HTMLElement | null;
}

function guard(onfocus: (event: FocusEvent) => void, keep: (element: HTMLElement | null) => void) {
	return {
		...focusGuardProps(onfocus),
		...attachmentProps(attachRef<HTMLElement>(keep)),
	} as GuardProps;
}

/** The trigger's guards, rendered around it while its item is open. */
export function useTriggerGuards(
	store: Store,
	guards: NavigationMenuGuards,
	triggerElement: () => HTMLElement | null,
): { readonly beforeOutside: GuardProps; readonly afterOutside: GuardProps } {
	return {
		beforeOutside: guard(
			(event) => {
				const floating = floatingOf(store);
				if (floating && isOutsideEvent(event, floating)) {
					guards.beforeInside?.focus();
				} else {
					getPreviousTabbable(triggerElement())?.focus();
				}
			},
			(element) => (guards.beforeOutside = element),
		),
		afterOutside: guard(
			(event) => {
				const floating = floatingOf(store);
				const trigger = triggerElement();
				if (floating && isOutsideEvent(event, floating)) {
					// The viewport stops being inert now: `focus()` can't land in an inert subtree.
					flushSync(() => store.setViewportInert(false));
					(guards.afterInside ?? trigger)?.focus();
					return;
				}
				let nextTabbable = getNextTabbable(trigger);
				const inline = store.popup.nested && !store.popup.positionerElement;
				if (inline && floating && nextTabbable && contains(floating, nextTabbable)) {
					nextTabbable = getTabbableNearElement(guards.afterInside, 1);
				}
				nextTabbable?.focus();
				if (!inline && !contains(store.rootElement as HTMLElement | null, nextTabbable)) {
					store.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
				}
			},
			(element) => (guards.afterOutside = element),
		),
	};
}

/** The Viewport's guards, rendered inside it. */
export function useViewportGuards(
	store: Store,
	guards: NavigationMenuGuards,
): { readonly beforeInside: GuardProps; readonly afterInside: GuardProps } {
	return {
		beforeInside: guard(
			(event) => {
				const floating = floatingOf(store);
				if (floating && isOutsideEvent(event, floating)) {
					getNextTabbable(floating)?.focus();
				} else {
					guards.beforeOutside?.focus();
				}
			},
			(element) => (guards.beforeInside = element),
		),
		afterInside: guard(
			(event) => {
				const floating = floatingOf(store);
				if (floating && isOutsideEvent(event, floating)) {
					getPreviousTabbable(floating)?.focus();
				} else {
					guards.afterOutside?.focus();
				}
			},
			(element) => (guards.afterInside = element),
		),
	};
}
