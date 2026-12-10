// The viewport a virtual keyboard changes: a stubbed `visualViewport` (its
// height, offset and scale, and the `resize` and `scroll` events), a fixed or resizable
// `window.innerHeight`, a `100svh` height (Chrome on iOS), and animation frames to wait for.

export function mockVisualViewport(height: number) {
	const original = Object.getOwnPropertyDescriptor(window, "visualViewport");
	const listeners = new Map<string, Set<EventListener>>();
	const viewport = {
		height,
		offsetTop: 0,
		scale: 1,
		addEventListener(type: string, listener: EventListener) {
			if (!listeners.has(type)) {
				listeners.set(type, new Set());
			}
			listeners.get(type)!.add(listener);
		},
		removeEventListener(type: string, listener: EventListener) {
			listeners.get(type)?.delete(listener);
		},
	};
	Object.defineProperty(window, "visualViewport", { configurable: true, value: viewport });
	const emit = (type: string) =>
		listeners.get(type)?.forEach((listener) => listener(new Event(type)));
	return {
		restore() {
			if (original) {
				Object.defineProperty(window, "visualViewport", original);
			} else {
				Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined });
			}
		},
		resize(next: number) {
			viewport.height = next;
			emit("resize");
		},
		setScale(next: number) {
			viewport.scale = next;
			emit("resize");
		},
		scroll(nextOffsetTop: number, nextHeight?: number) {
			viewport.offsetTop = nextOffsetTop;
			if (nextHeight !== undefined) {
				viewport.height = nextHeight;
			}
			emit("scroll");
		},
	};
}

export function mockWindowInnerHeight(innerHeight: number) {
	const original = Object.getOwnPropertyDescriptor(window, "innerHeight");
	Object.defineProperty(window, "innerHeight", { configurable: true, value: innerHeight });
	return () => {
		if (original) {
			Object.defineProperty(window, "innerHeight", original);
		}
	};
}

/** A `window.innerHeight` that `resize` changes, firing the window's `resize`. */
export function mockResizableInnerHeight(initialHeight: number) {
	const original = Object.getOwnPropertyDescriptor(window, "innerHeight");
	let innerHeight = initialHeight;
	Object.defineProperty(window, "innerHeight", { configurable: true, get: () => innerHeight });
	return {
		resize(nextHeight: number) {
			innerHeight = nextHeight;
			window.dispatchEvent(new Event("resize"));
		},
		restore() {
			if (original) {
				Object.defineProperty(window, "innerHeight", original);
			}
		},
	};
}

/** New Chrome on iOS shrinks `svh` for the keyboard before resizing the layout viewport. */
export function mockSmallViewportHeight(initialHeight: number) {
	const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight")!;
	let smallViewportHeight = initialHeight;
	Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
		configurable: true,
		get(this: HTMLElement) {
			return this.style.height === "100svh" ? smallViewportHeight : original.get!.call(this);
		},
	});
	return {
		set(nextHeight: number) {
			smallViewportHeight = nextHeight;
		},
		restore() {
			Object.defineProperty(HTMLElement.prototype, "offsetHeight", original);
		},
	};
}

export async function flushAnimationFrames(count: number) {
	for (let index = 0; index < count; index += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/** A 320px wide rect from `top` to `bottom`. */
export const rectFrom = (top: number, bottom: number) => new DOMRect(0, top, 320, bottom - top);

/** Stubs `scrollHeight` and `clientHeight`. */
export function defineScrollSize(element: Element, clientHeight: number, scrollHeight: number) {
	Object.defineProperties(element, {
		clientHeight: { configurable: true, value: clientHeight },
		scrollHeight: { configurable: true, value: scrollHeight },
	});
}

/** Applies a `scrollTo({ top })` at once instead of animating it. */
export function instantScrollTo(scroll: HTMLElement) {
	scroll.scrollTo = ((options?: ScrollToOptions | number) => {
		if (typeof options === "object" && options?.top !== undefined) {
			scroll.scrollTop = options.top;
		}
	}) as typeof scroll.scrollTo;
}
