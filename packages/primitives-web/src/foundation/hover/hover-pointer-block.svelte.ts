// The pointer block of a hover-opened popup whose trigger asks for it (a navigation menu's): while
// the pointer travels to the popup, only the trigger and the popup take pointer input in a scope,
// so what the pointer crosses doesn't react. The popup's `HoverInteraction` holds the block.
import { isHoverOpenEvent } from "@sohedra/primitives-core/foundation/hover";
import type { HoverPopupView } from "@sohedra/primitives-core/foundation/hover";
import { isMouseLikePointerType } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";

import { closest, isElement, ownerDocument, type WebTypes } from "../kernel/index.js";

/** What the pointer block reads of a popup: its hover state, open state and how it opened. */
export type PointerBlockView = Pick<
	HoverPopupView<WebTypes>,
	"hover" | "open" | "openEventType" | "anchorElement"
>;

// The element whose pointer input is blocked, by the hover state that blocked it: one block per
// scope. Module-level: the page has one pointer.
const pointerBlockOwners = new WeakMap<Element, NonNullable<PointerBlockView["hover"]>>();

/**
 * Blocks pointer input in `scope` except on the trigger (`reference`) and the popup (`floating`),
 * so the items the pointer crosses on its way to the popup don't react.
 */
export function blockPointerEventsOutside(
	popup: PointerBlockView,
	scope: HTMLElement | SVGSVGElement,
	reference: HTMLElement | SVGSVGElement,
	floating: HTMLElement,
): void {
	const hover = popup.hover;
	if (hover === null) {
		return;
	}
	const owner = pointerBlockOwners.get(scope);
	if (owner && owner !== hover) {
		owner.clearPointerBlock();
	}
	// Its own previous block goes first: replacing it afterwards would undo the styles just set on a
	// shared scope.
	hover.clearPointerBlock();
	pointerBlockOwners.set(scope, hover);
	scope.style.pointerEvents = "none";
	reference.style.pointerEvents = "auto";
	floating.style.pointerEvents = "auto";
	hover.setPointerBlock({
		dispose() {
			if (pointerBlockOwners.get(scope) === hover) {
				scope.style.removeProperty("pointer-events");
				reference.style.removeProperty("pointer-events");
				floating.style.removeProperty("pointer-events");
				pointerBlockOwners.delete(scope);
			}
		},
	});
}

/**
 * The pointer moves over another trigger of an open popup that blocks pointer input: only that
 * trigger and the popup (`floating`) take pointer input on the page.
 */
export function blockPointerEventsOverTrigger(
	popup: PointerBlockView,
	trigger: HTMLElement,
	floating: HTMLElement | null,
	mouseOnly: boolean,
): void {
	const hover = popup.hover;
	if (hover === null || (mouseOnly && !isMouseLikePointerType(hover.pointerType))) {
		return;
	}
	if (popup.open && hover.blockPointerEvents && floating) {
		blockPointerEventsOutside(popup, trigger.ownerDocument.body, trigger, floating);
	}
}

/**
 * While a hover-opened popup that blocks pointer input is open, only it (`floating`) and its
 * trigger take pointer input in `scope` when it gives one, else in the page. Call once while the
 * popup's hover wiring initialises.
 */
export function usePointerBlock(
	popup: PointerBlockView,
	options: () => {
		readonly enabled: boolean;
		readonly floating: HTMLElement | null;
		readonly scope: HTMLElement | null;
	},
): void {
	// The block lasts while the popup is open with a hover; a close or another trigger lifts it.
	$effect(() => {
		const { enabled, floating } = options();
		const reference = popup.anchorElement;
		const hover = popup.hover;
		if (!enabled || !popup.open || !floating || !isElement(reference) || hover === null) {
			return;
		}
		untrack(() => {
			if (!hover.blockPointerEvents || !isHoverOpenEvent(popup.openEventType)) {
				return;
			}
			const blocked =
				options().scope ??
				(closest(reference, "[data-rootownerid]") as HTMLElement | null) ??
				ownerDocument(floating).body;
			blockPointerEventsOutside(popup, blocked, reference as HTMLElement, floating);
		});
		return () => hover.clearPointerBlock();
	});
}
