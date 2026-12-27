import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";

/** The angles of a slide along each axis, for the `consume-slide-event` that keeps it from a scroll-view. */
export const SLIDE_ANGLES: Readonly<Record<Orientation, [number, number][]>> = {
	horizontal: [
		[-45, 45],
		[135, 180],
		[-180, -135],
	],
	vertical: [
		[45, 135],
		[-135, -45],
	],
};
