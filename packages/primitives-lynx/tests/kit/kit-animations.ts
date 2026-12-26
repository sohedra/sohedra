// Transitions, as Lynx tells of them.
import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";

/** Has Lynx start a transition of each element that is asked for its box, before it answers. */
export function startTransitions(): void {
	hostApp.answer("boundingClientRect", (_params, element) => {
		void fireEvent(element, "transitionstart");
		return { left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 };
	});
}
