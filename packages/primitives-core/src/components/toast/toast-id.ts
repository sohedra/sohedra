// The ids toasts get when the caller gives none: a counter, so ids never repeat in a page.
let counter = 0;

/** A generated toast id, unique in the page. */
export function generateToastId(): string {
	counter += 1;
	return `toast-${Math.random().toString(36).slice(2, 6)}-${counter}`;
}
