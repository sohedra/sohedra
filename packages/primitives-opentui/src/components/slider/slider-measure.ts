// The control and the thumbs as a press needs them.
import type { Renderable } from "@opentui/core";
import type { MeasuredThumb, MeasuredTrack } from "@sohedra/primitives-core/slider";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** Boundary: a slider's parts are boxes, or what a `render` snippet put in their place. */
const boxOf = (element: OpenTUIElement) => element.renderable as Renderable;

/** The control as a track. */
export function measureTrack(control: OpenTUIElement): MeasuredTrack {
	const { screenX: x, screenY: y, width, height } = boxOf(control);
	return { rect: { x, y, width, height }, startPadding: 0, endPadding: 0 };
}

/** The thumbs' centers and sizes; `isDisabled` answers for the thumb at an index. */
export function measureThumbs(
	thumbs: readonly (OpenTUIElement | null)[],
	vertical: boolean,
	isDisabled: (index: number) => boolean,
): (MeasuredThumb | null)[] {
	return thumbs.map((thumb, index) => {
		if (!thumb) return null;
		const { screenX, screenY, width, height } = boxOf(thumb);
		const [start, size] = vertical ? [screenY, height] : [screenX, width];
		return { midpoint: start + size / 2, size, disabled: isDisabled(index) };
	});
}
