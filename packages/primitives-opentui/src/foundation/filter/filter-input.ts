import type { InputRenderable, KeyEvent } from "@opentui/core";
import type { FilterKeyAction } from "@sohedra/primitives-core/foundation/filter";
import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachmentProps, keyFactsOf, type Props, usePlatform } from "../kernel/index.js";
import type { FilterInput, FilterInputOptions, FilterInputView } from "./filter-types.js";

/** The platform's own limit cuts a longer text without a word. */
const LONGEST_TEXT = 100_000;

/**
 * The text field of a list that filters (Select.Input, Menu.Input): it has focus while the popup is open,
 * its text is the query, and its keys work on the list. Call it while the part starts.
 */
export function useFilterInput(
	filter: FilterInputView,
	options: () => FilterInputOptions,
): FilterInput {
	const { events } = usePlatform();
	let input: InputRenderable | null = null;

	function onInput(shown: string) {
		// OpenTUI also tells of a text that was written, and hands a typed one over without its key.
		if (shown === filter.query.shown) return;
		filter.edit(shown, events.none());
		if (input && input.value !== filter.query.shown) {
			input.value = filter.query.shown;
		}
	}
	function onKeyDown(event: KeyEvent) {
		filter.modality.keyDown();
		const { action, isTyping } = actionOf(event);
		if (action === "edit" && !isTyping) return;
		// What the field would do itself, it does after this: nothing it types into is prevented.
		if (action === "activate" || action === "block" || action === "close") {
			event.preventDefault();
			event.stopPropagation();
		}
		// A held key chooses nothing: it may be the one that opened the list.
		if (action === "activate" && event.repeated) return;
		options().onAction(action, event);
	}
	const actionOf = (event: KeyEvent) => {
		const facts = keyFactsOf(event);
		const action: FilterKeyAction = filter.keyAction(facts, input?.value !== "", {
			atStart: input?.cursorOffset === 0,
			atEnd: input?.cursorOffset === input?.value.length,
		});
		return { action, isTyping: isTypingKey(facts) };
	};
	const attachments = attachmentProps((element: OpenTUIElement) => {
		// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
		input = element.renderable as InputRenderable;
		filter.setInputElement(element);
		return () => {
			input = null;
			filter.setInputElement(null);
		};
	});
	return {
		get props(): Props {
			return {
				value: filter.query.shown,
				focusable: !options().disabled,
				maxLength: LONGEST_TEXT,
				onInput,
				onKeyDown,
				onMouseDown: filter.modality.pointer,
				onMouseMove: filter.modality.pointer,
				onFocus: () => filter.inputFocused(false, false),
				onBlur: filter.modality.blurred,
				...attachments,
			};
		},
	};
}
