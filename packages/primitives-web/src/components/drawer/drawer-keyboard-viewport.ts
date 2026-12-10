import { userAgent } from "../../foundation/kernel/index.js";

const KEYBOARD_RESIZE_THRESHOLD = 60;

/** The band of the layout viewport the keyboard leaves visible. */
export interface KeyboardVisualViewport {
	readonly top: number;
	readonly bottom: number;
	/** Whether the browser is still resizing the layout viewport to the visual viewport. */
	readonly resizing: boolean;
}

/**
 * Reads the software keyboard from the visual viewport. New Chrome on iOS shrinks `svh` for the
 * keyboard and then the layout viewport to the visual one: the keyboard's visual height is
 * remembered so it stays detected once the overlap is gone, until the visual height changes a
 * lot. On Android, a drop of the layout viewport below the tallest height seen at its width is the
 * keyboard too (`interactive-widget=resizes-content`, resizing WebViews). `null` while
 * pinch-zoomed or with no keyboard.
 */
export class KeyboardViewportReader {
	readonly #win: Window;
	#keyboardVisualHeight = -1;
	#probe: HTMLElement | null = null;
	#layoutWidth: number;
	#tallestLayoutHeight: number;

	constructor(win: Window) {
		this.#win = win;
		this.#layoutWidth = win.innerWidth;
		this.#tallestLayoutHeight = win.innerHeight;
	}

	read(): KeyboardVisualViewport | null {
		const win = this.#win;
		const visualViewport = win.visualViewport;
		if (!visualViewport || visualViewport.scale !== 1) {
			return null;
		}
		const layoutHeight = win.innerHeight;
		const visualHeight = visualViewport.height;
		const layoutShrunk = this.#layoutShrunk(layoutHeight);
		if (layoutHeight - visualHeight > KEYBOARD_RESIZE_THRESHOLD || layoutShrunk) {
			this.#keyboardVisualHeight = visualHeight;
		} else if (Math.abs(visualHeight - this.#keyboardVisualHeight) > KEYBOARD_RESIZE_THRESHOLD) {
			this.#keyboardVisualHeight = -1;
			return null;
		}
		if (!this.#probe) {
			const doc = win.document;
			this.#probe = doc.createElement("div");
			this.#probe.style.cssText = "position:fixed;top:0;height:100svh;visibility:hidden";
			doc.body.appendChild(this.#probe);
		}
		const layoutFollows = this.#probe.offsetHeight - visualHeight <= KEYBOARD_RESIZE_THRESHOLD;
		const top = Math.max(0, visualViewport.offsetTop);
		return {
			top,
			// Fixed content already sits above the keyboard: an inset would lift it twice.
			bottom: layoutFollows ? layoutHeight : Math.min(layoutHeight, top + visualHeight),
			resizing: layoutFollows && Math.abs(layoutHeight - visualHeight) >= 1,
		};
	}

	/** Whether the layout viewport dropped below the tallest height seen at its width, on Android. */
	#layoutShrunk(layoutHeight: number): boolean {
		// iOS Safari's toolbar changes the layout viewport's height about as much as a keyboard.
		if (!userAgent.os.android) {
			return false;
		}
		const width = this.#win.innerWidth;
		if (width !== this.#layoutWidth) {
			this.#layoutWidth = width;
			this.#tallestLayoutHeight = layoutHeight;
		}
		this.#tallestLayoutHeight = Math.max(this.#tallestLayoutHeight, layoutHeight);
		return this.#tallestLayoutHeight - layoutHeight > KEYBOARD_RESIZE_THRESHOLD;
	}

	/** Forgets the remembered keyboard height (focus left the keyboard's fields). */
	forget(): void {
		this.#keyboardVisualHeight = -1;
	}

	/** Removes the measuring probe. */
	destroy(): void {
		this.#probe?.remove();
		this.#probe = null;
	}
}
