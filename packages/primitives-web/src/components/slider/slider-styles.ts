// The inline styles that place the indicator and the thumbs along the control.
import { visuallyHidden } from "../../foundation/kernel/index.js";
import { SLIDER_INSET_VARIABLES } from "./slider-attributes.js";
import type { ThumbStyleOptions } from "./slider-types.js";

const { position: POSITION, startPosition: START, relativeSize: SIZE } = SLIDER_INSET_VARIABLES;

/**
 * The indicator's style: from the start (or the first thumb of a range) to the last thumb. Inset
 * thumbs report their positions (`start`, `end`); until they have, the indicator is hidden.
 */
export function indicatorStyle(
	vertical: boolean,
	range: boolean,
	inset: boolean,
	start: number | undefined,
	end: number | undefined,
): string {
	const styles: string[] = [];
	if (inset && (start === undefined || (range && end === undefined))) {
		styles.push("visibility: hidden");
	}
	styles.push(`position: ${vertical ? "absolute" : "relative"}`);
	styles.push(`${vertical ? "width" : "height"}: inherit`);
	let startValue = `${start ?? 0}%`;
	let sizeValue = `${(end ?? 0) - (start ?? 0)}%`;
	if (inset) {
		styles.push(`${START}: ${startValue}`);
		startValue = `var(${START})`;
		if (range) {
			styles.push(`${SIZE}: ${sizeValue}`);
			sizeValue = `var(${SIZE})`;
		}
	}
	styles.push(`${vertical ? "bottom" : "inset-inline-start"}: ${range ? startValue : 0}`);
	styles.push(`${vertical ? "height" : "width"}: ${range ? sizeValue : startValue}`);
	return styles.join("; ");
}

/**
 * A thumb's style: centred on its value along the control (an inset thumb on its measured
 * position, hidden until measured). A thumb whose value can't be placed is visually hidden.
 */
export function thumbStyle(options: ThumbStyleOptions): string {
	const { vertical, rtl, inset } = options;
	if (!inset && !Number.isFinite(options.percent)) {
		return visuallyHidden;
	}
	const styles = [
		"position: absolute",
		`${vertical ? "bottom" : "inset-inline-start"}: ${inset ? `var(${POSITION})` : `${options.percent}%`}`,
		`${vertical ? "left" : "top"}: 50%`,
		`translate: ${(vertical || !rtl ? -1 : 1) * 50}% ${(vertical ? 1 : -1) * 50}%`,
	];
	if (options.zIndex !== undefined) {
		styles.push(`z-index: ${options.zIndex}`);
	}
	if (inset) {
		styles.push(`${POSITION}: ${options.positionPercent ?? 0}%`);
		if (options.positionPercent === undefined) {
			styles.push("visibility: hidden");
		}
	}
	return styles.join("; ");
}

/** A thumb's range input: visually hidden over the whole thumb (VoiceOver's focus ring matches). */
export function thumbInputStyle(vertical: boolean, rtl: boolean): string {
	const writingMode = vertical ? `; writing-mode: ${rtl ? "vertical-rl" : "vertical-lr"}` : "";
	return `${visuallyHidden}; top: 0; width: 100%; height: 100%${writingMode}`;
}
