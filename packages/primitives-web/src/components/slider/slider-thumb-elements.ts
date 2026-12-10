// The thumbs as Slider.Control, Slider.Thumb and Slider.Label find, measure and focus them.
import type { MeasuredThumb } from "@sohedra/primitives-core/slider";

import { isHTMLElement } from "../../foundation/kernel/index.js";

/** A thumb's range input. */
export function thumbInput(thumb: Element | null | undefined): HTMLInputElement | null {
	return thumb?.querySelector<HTMLInputElement>('input[type="range"]') ?? null;
}

/** An element's center along the slider's axis. */
export function getMidpoint(element: Element, vertical: boolean): number {
	const rect = element.getBoundingClientRect();
	return vertical ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2;
}

/** The thumbs as a press needs them: center, size and whether each is disabled. */
export function measureThumbs(
	thumbs: readonly (Element | null)[],
	vertical: boolean,
): (MeasuredThumb | null)[] {
	return thumbs.map((thumb) => {
		if (!isHTMLElement(thumb)) {
			return null;
		}
		const rect = thumb.getBoundingClientRect();
		return {
			midpoint: vertical ? (rect.top + rect.bottom) / 2 : (rect.left + rect.right) / 2,
			size: vertical ? rect.height : rect.width,
			disabled: thumbInput(thumb)?.disabled === true,
		};
	});
}

/** Focuses a thumb's input after a pointer press, without a focus ring. */
export function focusThumbInput(thumb: HTMLElement | null): void {
	thumbInput(thumb)?.focus({
		preventScroll: true,
		// Keeps a pointer press from showing a focus ring where the option is supported.
		focusVisible: false,
	} as FocusOptions);
}

/**
 * Where an inset thumb's center sits, as a percentage of the control: it travels the control's
 * length less its own size. `undefined` when it can't be placed.
 */
export function measureInsetPosition(
	control: Element,
	thumb: Element,
	vertical: boolean,
	percent: number,
): number | undefined {
	const side = vertical ? "height" : "width";
	const thumbRect = thumb.getBoundingClientRect();
	const controlRect = control.getBoundingClientRect();
	const travel = controlRect[side] - thumbRect[side];
	const offset = thumbRect[side] / 2 + (travel * percent) / 100;
	const position = (offset / controlRect[side]) * 100;
	return Number.isFinite(position) ? position : undefined;
}
