// The control and the thumbs as a press needs them.
import type { MeasuredThumb, MeasuredTrack } from "@sohedra/primitives-core/slider";
import type { LynxElement } from "@sohedra/svelte-lynx";

/** Where `element` is in the page now, its transform included; Lynx answers asynchronously. */
function boxOf(element: LynxElement) {
	return element.invoke("boundingClientRect", { androidEnableTransformProps: true });
}

/** The control as a track. */
export async function measureTrack(control: LynxElement): Promise<MeasuredTrack> {
	const { left, top, width, height } = await boxOf(control);
	return { rect: { x: left, y: top, width, height }, startPadding: 0, endPadding: 0 };
}

/** The thumbs' centers and sizes; `isDisabled` answers for the thumb at an index. */
export function measureThumbs(
	thumbs: readonly (LynxElement | null)[],
	vertical: boolean,
	isDisabled: (index: number) => boolean,
): Promise<(MeasuredThumb | null)[]> {
	return Promise.all(
		thumbs.map(async (thumb, index) => {
			if (!thumb) return null;
			const { left, top, width, height } = await boxOf(thumb);
			const [start, size] = vertical ? [top, height] : [left, width];
			return { midpoint: start + size / 2, size, disabled: isDisabled(index) };
		}),
	);
}
