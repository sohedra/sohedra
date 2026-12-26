// An element's transitions, as Lynx tells of them.
import { fireEvent, hostApp, type ScreenElement } from "@sohedra/svelte-lynx/testing";

/** Has Lynx start a transition of `element` with its next update, and tell of it in time. */
export function startTransition(element: ScreenElement): void {
	hostApp.answer("boundingClientRect", () => {
		void fireEvent(element, "transitionstart");
		return { left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 };
	});
}
