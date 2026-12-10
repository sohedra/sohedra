// Capturing a pointer on an element, and releasing it, for a gesture that follows the pointer.

/** Captures or releases a pointer, ignoring a pointer that is already gone. */
export function changePointerCapture(
	element: HTMLElement,
	pointerId: number,
	method: "setPointerCapture" | "releasePointerCapture",
): void {
	const change = element[method];
	if (typeof change !== "function") {
		return;
	}
	try {
		change.call(element, pointerId);
	} catch (error) {
		if (error && typeof error === "object" && "name" in error && error.name === "NotFoundError") {
			return;
		}
		throw error;
	}
}
