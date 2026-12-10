import { getComputedStyle } from "../../foundation/kernel/index.js";

/** The space (px) kept between a focused field and the keyboard. */
export const KEYBOARD_VISIBILITY_MARGIN = 16;

/**
 * Extra bottom padding on the scroll container of a field the keyboard covers, so it can scroll
 * the field above the keyboard. Keeps the inline values it replaced to put back.
 */
export class KeyboardScrollSlack {
	#adjustment: {
		readonly element: HTMLElement;
		readonly overflowAnchor: string;
		readonly paddingBottom: string;
		readonly scrollPaddingBottom: string;
		readonly computedPaddingBottom: number;
		readonly computedScrollPaddingBottom: number;
	} | null = null;

	/** Puts back the container's own padding. */
	restore(): void {
		const adjustment = this.#adjustment;
		if (!adjustment) {
			return;
		}
		adjustment.element.style.overflowAnchor = adjustment.overflowAnchor;
		adjustment.element.style.paddingBottom = adjustment.paddingBottom;
		adjustment.element.style.scrollPaddingBottom = adjustment.scrollPaddingBottom;
		this.#adjustment = null;
	}

	/** Gives `element` `slack` px more to scroll (0 puts it back). */
	set(element: HTMLElement, slack: number): void {
		const rounded = Math.max(0, Math.ceil(slack));
		const current = this.#adjustment;
		if (current && (!current.element.isConnected || current.element !== element)) {
			this.restore();
		}
		if (rounded === 0) {
			this.restore();
			return;
		}
		let adjustment = this.#adjustment;
		if (!adjustment) {
			const styles = getComputedStyle(element);
			adjustment = {
				element,
				overflowAnchor: element.style.overflowAnchor,
				paddingBottom: element.style.paddingBottom,
				scrollPaddingBottom: element.style.scrollPaddingBottom,
				computedPaddingBottom: Number.parseFloat(styles.paddingBottom) || 0,
				computedScrollPaddingBottom: Number.parseFloat(styles.scrollPaddingBottom) || 0,
			};
			this.#adjustment = adjustment;
		}
		element.style.overflowAnchor = "none";
		// At least the visibility margin below the content, so the last field isn't flush with it.
		const padding = Math.max(adjustment.computedPaddingBottom, KEYBOARD_VISIBILITY_MARGIN);
		element.style.paddingBottom = `${rounded + padding}px`;
		element.style.scrollPaddingBottom = `${adjustment.computedScrollPaddingBottom + KEYBOARD_VISIBILITY_MARGIN}px`;
	}
}
