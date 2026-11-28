import { on } from "svelte/events";

import { webScheduler } from "../kernel/index.js";

/**
 * Calls `onReset` a task after the form `control` belongs to is natively reset and not prevented:
 * `reset` fires before the browser resets the controls, and a trusted click runs microtasks in
 * between. `reset` isn't composed, so the listener sits on the control's document or shadow root.
 * Returns the cleanup.
 */
export function onFormReset(control: Element, onReset: () => void): () => void {
	let cancelPending: (() => void) | undefined;
	const off = on(
		control.getRootNode() as Document | ShadowRoot,
		"reset",
		(event) => {
			const form = "form" in control ? (control as HTMLInputElement).form : null;
			if (form === null || event.target !== form) {
				return;
			}
			cancelPending?.();
			cancelPending = webScheduler.timeout(() => {
				cancelPending = undefined;
				if (!event.defaultPrevented) {
					onReset();
				}
			}, 0);
		},
		{ capture: true },
	);
	return () => {
		off();
		cancelPending?.();
		cancelPending = undefined;
	};
}
