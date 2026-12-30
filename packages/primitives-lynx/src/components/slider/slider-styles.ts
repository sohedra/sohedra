// Where the indicator and the thumbs sit along the control.
import type { ThumbPlace } from "./slider-types.js";

/** The side of the control its values start from. */
function startOf(vertical: boolean, rtl: boolean): "bottom" | "left" | "right" {
	if (vertical) {
		return "bottom";
	}
	return rtl ? "right" : "left";
}

/**
 * The indicator's style: from the start (or the first thumb of a range, `from`) to the last thumb, in
 * percent of the control. An inset thumb covers that place too, wherever it is.
 */
export function indicatorStyle(vertical: boolean, rtl: boolean, from: number, to: number): string {
	const across = vertical ? "left: 0; width: 100%" : "top: 0; height: 100%";
	const along = `${startOf(vertical, rtl)}: ${from}%; ${vertical ? "height" : "width"}: ${to - from}%`;
	return `position: absolute; ${across}; ${along}`;
}

/**
 * A thumb's style: centred on its value along the control. An inset one is moved back by the same
 * part of its own size, which keeps it inside. A thumb whose value can't be placed isn't shown.
 */
export function thumbStyle({ vertical, rtl, inset, percent }: ThumbPlace): string {
	if (!Number.isFinite(percent)) {
		return "display: none";
	}
	const start = startOf(vertical, rtl);
	const back = `${(start === "left" ? -1 : 1) * (inset ? percent : 50)}%`;
	const across = vertical ? "left: 50%" : "top: 50%";
	const move = vertical ? `-50%, ${back}` : `${back}, -50%`;
	return `position: absolute; ${start}: ${percent}%; ${across}; transform: translate(${move})`;
}
