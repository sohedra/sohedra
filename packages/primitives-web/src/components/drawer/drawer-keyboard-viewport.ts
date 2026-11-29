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
 * lot. `null` while pinch-zoomed or with no keyboard.
 */
export class KeyboardViewportReader {
	readonly #win: Window;
	#keyboardVisualHeight = -1;
	#probe: HTMLElement | null = null;

	constructor(win: Window) {
		this.#win = win;
	}

	read(): KeyboardVisualViewport | null {
		const win = this.#win;
		const visualViewport = win.visualViewport;
		if (!visualViewport || visualViewport.scale !== 1) {
			return null;
		}
		const layoutHeight = win.innerHeight;
		const visualHeight = visualViewport.height;
		if (layoutHeight - visualHeight > KEYBOARD_RESIZE_THRESHOLD) {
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
