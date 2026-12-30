import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** Every popup trigger, and whether it is off: a box has no attribute to say so. */
const triggers = new WeakMap<OpenTUIElement, () => boolean>();

/** Marks `element` as a popup's trigger until the returned release; `isDisabled` is asked when needed. */
export function markPopupTrigger(element: OpenTUIElement, isDisabled: () => boolean): () => void {
	triggers.set(element, isDisabled);
	return () => {
		triggers.delete(element);
	};
}

/** Whether `element` is a popup's trigger. */
export const isPopupTrigger = (element: OpenTUIElement): boolean => triggers.has(element);

/** Whether `element` is a popup's trigger that is on. */
export const isEnabledTrigger = (element: OpenTUIElement): boolean =>
	triggers.get(element)?.() === false;
