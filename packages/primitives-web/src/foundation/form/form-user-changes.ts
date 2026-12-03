import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";

const ALWAYS = () => true;

// The events inputs fire to announce the user's changes, so their own listeners skip them.
const announcements = new WeakSet<Event>();

/**
 * Whether `event` announces a user change the store already took (see `attachUserChanges`), as
 * opposed to a value set on the input from outside.
 */
export function isUserChangeEvent(event: Event): boolean {
	return announcements.has(event);
}

/**
 * Announces the user's accepted changes on a control's input as a native field's own edits are: each
 * time `changes` (the store's count of them) moves, the input fires bubbling `input` then `change`,
 * unless `moved` says the change left this input alone. A value the app sets fires nothing.
 */
export function attachUserChanges(
	changes: () => number,
	moved: () => boolean = ALWAYS,
): Attachment<HTMLInputElement> {
	const announce = (input: HTMLInputElement, type: "input" | "change") => {
		const event = new Event(type, { bubbles: true });
		announcements.add(event);
		input.dispatchEvent(event);
	};
	return (input) => {
		// The input announces each accepted user change, after its value follows the store's.
		watch(
			changes,
			() => {
				if (moved()) {
					announce(input, "input");
					announce(input, "change");
				}
			},
			{ lazy: true },
		);
	};
}
