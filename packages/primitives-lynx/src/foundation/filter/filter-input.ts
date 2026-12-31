import type { FilterKeyAction } from "@sohedra/primitives-core/foundation/filter";
import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import {
	type LynxElement,
	type LynxElements,
	type LynxEvent,
	type LynxKeyEvent,
	systemInfo,
} from "@sohedra/svelte-lynx";

import {
	attachmentProps,
	isPhone,
	keyFactsOf,
	type Props,
	takeKey,
	useFocusRecord,
} from "../kernel/index.js";
import type { FilterInput, FilterInputOptions, FilterInputView } from "./filter-types.js";

/** The platform's own limit cuts a longer text without a word. */
const LONGEST_TEXT = 100_000;

/** What a key that another element had does in each field on the page. */
const fields = new WeakMap<LynxElement, (event: LynxKeyEvent) => void>();

/** The keys that move the caret in a line of text. */
const CARET_KEYS: ReadonlySet<string> = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

/** A key that types is the control's that has it, and no name for a list around that to find. */
export function takeTypedKey(event: LynxKeyEvent): void {
	if (isTypingKey(keyFactsOf(event))) {
		takeKey(event);
	}
}

/** A key on a text field: one that types or moves the caret is the field's, and not a list's around it. */
export function takeFieldKey(event: LynxKeyEvent): void {
	takeTypedKey(event);
	if (CARET_KEYS.has(event.key)) {
		takeKey(event);
	}
}

/** Keeps what a key that another element had does in the field `input`, for `pressInField`. */
export function attachField(input: LynxElement, press: (event: LynxKeyEvent) => void): void {
	fields.set(input, press);
}

/** Does in the field `input` what the key does there, which another element had. */
export function pressInField(input: LynxElement, event: LynxKeyEvent): void {
	fields.get(input)?.(event);
}

/** Whether an input method composes the text: an Android keyboard takes all typing for one composition. */
export const isComposed = (isComposing = false): boolean =>
	isComposing && (systemInfo.platform === "iOS" || !isPhone());

/**
 * The text field of a list that filters (Select.Input, Menu.Input): it has focus while the popup is open,
 * its text is the query, and its keys work on the list. Call it while the part starts.
 */
export function useFilterInput(
	filter: FilterInputView,
	options: () => FilterInputOptions,
): FilterInput {
	/** Whether an input method composes the text now: the query waits for its end. */
	let isComposing = false;
	/** Whether the last key was a Space that worked on the list: a desktop then also types it. */
	let isSpaceUsed = false;

	const oninput: LynxElements["input"]["oninput"] = (event) => {
		const { value } = event.detail;
		const wasComposing = isComposing;
		isComposing = isComposed(event.detail.isComposing);
		// Lynx also tells of a text that was written.
		if (isComposing || (!wasComposing && value === filter.query.shown)) return;
		if (!isSpaceUsed) {
			filter.edit(value, event);
		}
		isSpaceUsed = false;
		if (filter.query.shown !== value) {
			// The attribute still has the old text, so writing it again would reach nothing.
			void event.currentTarget.invoke("setValue", { value: filter.query.shown });
		}
	};
	const caret = { atStart: false, atEnd: false };
	/** Whether the last key was an Enter that was answered: a desktop then also confirms the text. */
	let isAnswered = false;
	const onconfirm: LynxElements["input"]["onconfirm"] = (event) => {
		if (isAnswered) return;
		const enter = {
			key: "Enter",
			composing: false,
			shiftKey: false,
			ctrlKey: false,
			altKey: false,
			metaKey: false,
		};
		options().onAction(filter.keyAction(enter, filter.query.shown !== "", caret), event);
	};
	function onkeydown(event: LynxKeyEvent) {
		filter.modality.keyDown();
		isAnswered = event.key === "Enter";
		isSpaceUsed = false;
		if (isComposing) {
			// It is the input method's, to pick a text or to take it.
			takeKey(event);
			return;
		}
		const facts = keyFactsOf(event);
		const action: FilterKeyAction = filter.keyAction(facts, filter.query.shown !== "", caret);
		isSpaceUsed = event.key === " " && action !== "edit";
		// A held key presses an item once, and none if it opened the popup.
		if (event.repeat && action === "activate") return;
		if (action !== "edit" || isTypingKey(facts)) {
			options().onAction(action, event);
		}
	}
	const record = useFocusRecord();
	const attachments = attachmentProps((element: LynxElement) => {
		filter.setInputElement(element);
		attachField(element, (event) => {
			onkeydown(event);
			const facts = keyFactsOf(event);
			// The focus comes too late for a letter to reach the field by itself.
			if (isTypingKey(facts) && !options().disabled) {
				filter.edit(filter.query.shown + facts.key, event);
			}
		});
		return () => filter.setInputElement(null);
	});
	return {
		get props(): Props {
			return {
				value: filter.query.shown,
				disabled: options().disabled,
				maxlength: LONGEST_TEXT,
				"confirm-type": "done",
				// In a popup too high for its room, the list alone gives way.
				style: "flex-shrink: 0",
				oninput,
				onconfirm,
				// A phone sends the page no key.
				...(isPhone() ? {} : { onkeydown }),
				onfocus(event: LynxEvent) {
					record.props.onfocus(event);
					filter.inputFocused(false, false);
				},
				onblur() {
					record.props.onblur();
					filter.modality.blurred();
				},
				...attachments,
			};
		},
	};
}
