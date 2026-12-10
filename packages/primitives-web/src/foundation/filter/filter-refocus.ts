// The page-wide fact that focus is being handed back to a filter's input: `focus()` dispatches its
// events synchronously, so the handlers that run during the call (the input's, and those of the
// popups its focus event bubbles through) read it as the user staying, not leaving.
let refocusing = false;

/**
 * Hands focus back to the input that owns it while the user keeps interacting: the pointer entered
 * its popup, or a key landed on the list.
 */
export function refocusOwner(owner: HTMLElement): void {
	refocusing = true;
	try {
		owner.focus({ preventScroll: true });
	} finally {
		refocusing = false;
	}
}

/** Whether a focus event comes from {@link refocusOwner}. */
export function isRefocusingOwner(): boolean {
	return refocusing;
}
