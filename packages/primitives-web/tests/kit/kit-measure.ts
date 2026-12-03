// What a test fixes about measurement: an element's bounding rectangle and its offset size, the
// animations it reports, a ResizeObserver that never reports, and the popup size variables.

/** Makes `element.getBoundingClientRect()` return `rect`. */
export function mockBoundingClientRect(
	element: Element,
	rect: { x: number; y: number; width: number; height: number },
): void {
	const domRect = {
		x: rect.x,
		y: rect.y,
		width: rect.width,
		height: rect.height,
		top: rect.y,
		left: rect.x,
		right: rect.x + rect.width,
		bottom: rect.y + rect.height,
		toJSON: () => ({}),
	};
	Object.defineProperty(element, "getBoundingClientRect", {
		configurable: true,
		value: () => domRect,
	});
}

/** Makes `element.offsetWidth` and `element.offsetHeight` read `width()` and `height()`. */
export function defineSize(
	element: HTMLElement | SVGElement,
	width: () => number,
	height: () => number,
): void {
	Object.defineProperty(element, "offsetWidth", { configurable: true, get: width });
	Object.defineProperty(element, "offsetHeight", { configurable: true, get: height });
}

interface MockAnimation {
	finished: Promise<void>;
	resolveFinished: (() => void) | null;
}

function createAnimation(): MockAnimation {
	const animation: MockAnimation = { finished: Promise.resolve(), resolveFinished: null };
	animation.finished = new Promise<void>((resolve) => {
		animation.resolveFinished = resolve;
	});
	return animation;
}

/** Replaces `element.getAnimations()` with animations the test starts and finishes. */
export function mockAnimations(element: HTMLElement | SVGElement) {
	let currentAnimation = createAnimation();
	let activeAnimations: MockAnimation[] = [];

	Object.defineProperty(element, "getAnimations", {
		configurable: true,
		value: () => activeAnimations.map((animation) => ({ finished: animation.finished })),
	});

	return {
		start() {
			currentAnimation = createAnimation();
			activeAnimations.push(currentAnimation);
			return currentAnimation;
		},
		finish(animation: MockAnimation = currentAnimation) {
			const finished = animation.finished;
			animation.resolveFinished?.();
			animation.resolveFinished = null;
			activeAnimations = activeAnimations.filter((item) => item !== animation);
			return finished;
		},
	};
}

/** A ResizeObserver that never reports; returns the restore. */
export function mockResizeObserver(): () => void {
	const originalResizeObserver = globalThis.ResizeObserver;
	globalThis.ResizeObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	} as unknown as typeof ResizeObserver;
	return () => {
		globalThis.ResizeObserver = originalResizeObserver;
	};
}

/** The size variables of a popup that settled at `width` by `height`. */
export function primeOpenPopupSize(
	popup: HTMLElement | SVGElement,
	positioner: HTMLElement | SVGElement,
	width: number,
	height: number,
): void {
	popup.style.setProperty("--popup-width", "auto");
	popup.style.setProperty("--popup-height", "auto");
	positioner.style.setProperty("--positioner-width", `${width}px`);
	positioner.style.setProperty("--positioner-height", `${height}px`);
}

/** The size variables a popup and its positioner carry. */
export function getPopupSizeVars(
	popup: HTMLElement | SVGElement,
	positioner: HTMLElement | SVGElement,
) {
	return {
		popupWidth: popup.style.getPropertyValue("--popup-width"),
		popupHeight: popup.style.getPropertyValue("--popup-height"),
		positionerWidth: positioner.style.getPropertyValue("--positioner-width"),
		positionerHeight: positioner.style.getPropertyValue("--positioner-height"),
	};
}
