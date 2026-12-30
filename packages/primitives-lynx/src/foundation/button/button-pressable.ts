import type { LynxElement } from "@sohedra/svelte-lynx";

/** Each button and switch on the page. */
const pressables = new Set<LynxElement>();

/** Notes a button or a switch: a press on it is its own. Returns what forgets it. */
export function attachPressable(element: LynxElement): () => void {
	pressables.add(element);
	return () => void pressables.delete(element);
}

/** Whether an element is a field the user types in, the app's own `<input>` too. */
const isTextField = ({ tag }: LynxElement) => tag === "input" || tag === "textarea";

/** Whether `target` is a text field or such a part in `around`, or in one, also while that is disabled. */
export function isOnPressable(around: LynxElement, target: LynxElement | null): boolean {
	if (target && isTextField(target)) return true;
	return [...pressables].some(
		(each) => each !== around && each.contains(target) && around.contains(each),
	);
}
