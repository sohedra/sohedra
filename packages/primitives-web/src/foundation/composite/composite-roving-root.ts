import type { RovingFocus } from "@sohedra/primitives-core/foundation/composite";
import type { Attachment } from "svelte/attachments";
import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

import {
	attachmentProps,
	getTarget,
	isElementVisible,
	type Props,
	webScheduler,
	type WebTypes,
} from "../kernel/index.js";
import { readMove } from "../move/index.js";
import { isNativeInput, readCaret } from "./composite-caret.js";
import { COMPOSITE_ROOT_ATTRIBUTE } from "./composite-markers.js";
import { scrollIntoViewIfNeeded } from "./composite-scroll.js";

/**
 * A roving tab stop's root: its moves (the arrows, Home and End) move the highlight and focus, a
 * text field inside it selects its text on focus, and the items' changes keep the highlight on its
 * element. `props` go on the root element, which they mark as a composite root. Call it once while
 * the root initializes: it connects the items.
 */
export function useRovingFocusRoot<Metadata>(roving: RovingFocus<WebTypes, Metadata>): {
	readonly props: Props;
} {
	const collection = roving.collection;

	// The root element, for the handlers.
	let root: HTMLElement | null = null;

	const elementAt = (index: number): HTMLElement | null =>
		collection.elementAt(index) as HTMLElement | null;

	const scrollToItem = (index: number): void => {
		scrollIntoViewIfNeeded(root, elementAt(index), roving.rtl, roving.orientation);
	};

	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		const input = readMove(event);
		if (!root || input === null) {
			return;
		}
		const index = roving.move(input, { textInput: readCaret(getTarget(event)) });
		if (index === null) {
			return;
		}
		event.stopPropagation();
		event.preventDefault();
		scrollToItem(index);
		// Focuses after a focus manager's return focus, which runs in this task.
		webScheduler.microtask(() => {
			elementAt(index)?.focus();
		});
	};

	// A text field selects its whole value on focus, so the first arrow key moves its caret before
	// moving focus.
	const onfocusin: FocusEventHandler<HTMLElement> = (event) => {
		const target = getTarget(event);
		if (!root || !isNativeInput(target)) {
			return;
		}
		target.setSelectionRange(0, target.value.length);
	};

	// An active item among the first items comes into view while the root is attached, and the
	// tab stop reads whether the root is rendered visibly.
	const attachRoot: Attachment<HTMLElement> = (element) => {
		root = element;
		const stopRevealing = roving.events.on("reveal", scrollToItem);
		const detach = roving.attachRoot(() => !isElementVisible(element));
		return () => {
			stopRevealing();
			detach();
			if (root === element) {
				root = null;
			}
		};
	};

	roving.connect();

	return {
		props: {
			[COMPOSITE_ROOT_ATTRIBUTE]: "",
			onkeydown,
			onfocusin,
			...attachmentProps(attachRoot),
		},
	};
}
