import { type UserChanges, watch } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";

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
 * change `changes` records fires bubbling `input` then `change` on the input, unless the input at
 * `index()` (of a control with several) isn't one it moved. Changes with commits fire only `input`,
 * and each commit that carried a change of the input fires `change`, as a native range input does
 * on release. A value the app sets fires nothing.
 */
export function attachUserChanges(
	changes: UserChanges,
	index?: () => number,
): Attachment<HTMLInputElement> {
	const announce = (input: HTMLInputElement, type: "input" | "change") => {
		const event = new Event(type, { bubbles: true });
		announcements.add(event);
		input.dispatchEvent(event);
	};
	return (input) => {
		// The input announces each accepted user change, after its value follows the store's.
		watch(
			() => changes.count,
			() => {
				if (index === undefined || changes.isMoved(index())) {
					announce(input, "input");
					if (!changes.hasCommits) {
						announce(input, "change");
					}
				}
			},
			{ lazy: true },
		);
		if (changes.hasCommits) {
			// The input announces each commit of the user's changes that moved it.
			watch(
				() => changes.commits,
				() => {
					if (index === undefined || changes.isCommitted(index())) {
						announce(input, "change");
					}
				},
				{ lazy: true },
			);
		}
	};
}
