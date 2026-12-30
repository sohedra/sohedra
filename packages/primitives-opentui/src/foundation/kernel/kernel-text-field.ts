import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

const textBoxes = new WeakSet<OpenTUIElement>();

/** Notes that the box `element` takes what is typed, as OpenTUI's own text fields do. */
export function noteTextBox(element: OpenTUIElement): void {
	textBoxes.add(element);
}

/** Whether `element` takes what is typed: a text field of OpenTUI's, or a box that {@link noteTextBox} noted. */
export function isTextField(element: OpenTUIElement): boolean {
	const { renderable } = element;
	return (renderable !== null && "insertText" in renderable) || textBoxes.has(element);
}
