// Plays Lynx's layout on the engine fake: an element's box on the screen, which
// `boundingClientRect` answers, reported with `layoutchange` as Lynx would after a layout.
import { fireEvent, type render } from "@sohedra/lynx/testing";

export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

export type Lynx = Awaited<ReturnType<typeof render>>["lynx"];

/** Lays `element` out at `box`: what it measures, when `lynx` is given, and what Lynx reports. */
export async function report(element: Element, box: Box, lynx?: Lynx): Promise<void> {
	lynx?.setBoundingClientRect(element, box);
	await fireEvent(element, "layoutchange", {
		detail: {
			id: element.id,
			...box,
			right: box.left + box.width,
			bottom: box.top + box.height,
			dataset: {},
		},
	});
}

/** The element with `id`. */
export function byId(id: string): Element {
	const element = document.querySelector(`#${id}`);
	if (element === null) throw new Error(`No element #${id}.`);
	return element;
}
