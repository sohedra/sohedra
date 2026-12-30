// Where the indicator and the thumbs sit along the control.
import type { ThumbPlace } from "./slider-types.js";

/**
 * The indicator's options: from the start (or the first thumb of a range, `from`) to the last thumb,
 * in percent of the control. The thumb covers the cell it ends in.
 */
export function indicatorPlace(vertical: boolean, rtl: boolean, from: number, to: number) {
	const start = `${from}%` as const;
	const length = `${to - from}%` as const;
	if (vertical) {
		return { position: "absolute", left: 0, width: "100%", bottom: start, height: length } as const;
	}
	const along = { position: "absolute", top: 0, height: "100%", width: length } as const;
	return rtl ? { ...along, right: start } : { ...along, left: start };
}

/** A thumb's options: at its value along the control, moved back by the same part of its own length. */
export function thumbPlace({ vertical, rtl, percent, length, zIndex }: ThumbPlace) {
	const start = `${percent}%` as const;
	const back = (-percent / 100) * length;
	const place = { position: "absolute", zIndex } as const;
	if (vertical) {
		return { ...place, bottom: start, marginBottom: back };
	}
	return rtl
		? { ...place, right: start, marginRight: back }
		: { ...place, left: start, marginLeft: back };
}
