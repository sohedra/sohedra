import {
	createChangeEventDetails,
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { MoveInput } from "../../foundation/move/index.js";
import {
	comboboxInputEnter,
	comboboxInputMove,
	comboboxInputSpace,
	hasModifier,
} from "./combobox-rules.js";
import type {
	ComboboxInputEditFacts,
	ComboboxInputEditingView,
	ComboboxInputKeyView,
	ComboboxInputMove,
	ComboboxInputPress,
	ComboboxInputTextFacts,
} from "./combobox-types.js";

/**
 * What Combobox.Input does to its combobox: typing proposes the text, opens the popup and drops the
 * highlight; an inline list's highlight waits out the input's blur; Escape clears a closed
 * combobox, erasing reaches the chips, Enter and Space press the highlight; and a press around the
 * input focuses it.
 */
export class ComboboxInputEditing<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxInputEditingView<T>;

	// 2. Owned objects
	// Bookkeeping nothing renders: the inline highlight the input's blur put aside.
	#blurredIndex: number | null = null;

	/** Pure: reads no context. */
	constructor(combobox: ComboboxInputEditingView<T>) {
		this.#combobox = combobox;
	}

	#view(facts: ComboboxInputTextFacts): ComboboxInputKeyView {
		const combobox = this.#combobox;
		const selected = combobox.selection.current;
		return {
			...facts,
			interactive: !facts.disabled && combobox.interactive,
			readOnly: combobox.readOnly,
			open: combobox.popup.open,
			inline: combobox.inline,
			hasHighlight: combobox.activeIndex !== null,
			selectedCount: Array.isArray(selected) ? selected.length : 0,
		};
	}

	/** What Enter on the input does. */
	enter(input: KeyFacts, facts: ComboboxInputTextFacts): ComboboxInputPress {
		return comboboxInputEnter(input, this.#view(facts));
	}

	/** What Space on the input does. */
	space(input: KeyFacts, facts: ComboboxInputTextFacts): ComboboxInputPress {
		return comboboxInputSpace(input, this.#view(facts));
	}

	/** What a move on the input does. */
	move(input: MoveInput, facts: ComboboxInputTextFacts): ComboboxInputMove {
		return comboboxInputMove(input, this.#view(facts));
	}

	// 4. Intents
	/**
	 * The user edited the input's text to `value`: it is proposed as the input value, typed text
	 * opens the popup, and the highlight goes back to the input unless `autoHighlight` moves it.
	 * Returns whether the owner accepted the edit.
	 */
	edit = (
		value: string,
		facts: ComboboxInputEditFacts,
		event: PlatformEvent<T, typeof REASONS.inputChange>,
	): boolean => {
		const combobox = this.#combobox;
		const open = combobox.popup.open;
		const details = createChangeEventDetails(REASONS.inputChange, event);
		combobox.steps.setInputValue(value, details, { typed: facts.typed, edit: true });
		if (details.isCanceled) {
			return false;
		}
		this.#openOnTyping(value.trim(), facts, event);
		if (open && combobox.activeIndex !== null && !combobox.autoHighlight) {
			this.#clearHighlight(event);
		}
		return true;
	};

	/**
	 * The text changed to `value` during a composition, which doesn't filter yet: an outside input
	 * emptied without `openOnInputClick` closes, text opens the popup, and the highlight goes back
	 * to the input unless `autoHighlight` moves it to the composed text's first match.
	 */
	compose = (
		value: string,
		facts: ComboboxInputEditFacts,
		event: PlatformEvent<T, typeof REASONS.inputChange>,
	): void => {
		const combobox = this.#combobox;
		const open = combobox.popup.open;
		if (value === "" && !combobox.openOnInputClick && !combobox.inputInsidePopup) {
			combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.inputClear, event));
		}
		const trimmed = value.trim();
		this.#openOnTyping(trimmed, facts, event);
		if (open && combobox.activeIndex !== null && !(combobox.autoHighlight && trimmed !== "")) {
			this.#clearHighlight(event);
		}
	};

	#openOnTyping(
		trimmed: string,
		facts: ComboboxInputEditFacts,
		event: PlatformEvent<T, typeof REASONS.inputChange>,
	): void {
		const combobox = this.#combobox;
		const interactive = !facts.disabled && combobox.interactive;
		if (!interactive || !trimmed || !facts.typed) {
			return;
		}
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.inputChange, event));
		if (!combobox.autoHighlight) {
			this.#clearHighlight(event);
		}
	}

	#clearHighlight(event: PlatformEvent<T, typeof REASONS.inputChange>): void {
		this.#combobox.setIndices({ activeIndex: null, selectedIndex: null, event });
	}

	/**
	 * The input lost focus: an inline list puts its highlight aside until the input takes focus
	 * again, unless `autoHighlight` is `always`. A kept-mounted dialog's close puts nothing aside.
	 */
	blurred = (): void => {
		const combobox = this.#combobox;
		const index = combobox.activeIndex;
		if (combobox.inline && index !== null && combobox.autoHighlight !== "always") {
			this.#blurredIndex = combobox.highlight.hidden ? null : index;
			combobox.setIndices({ activeIndex: null });
		}
	};

	/** The popup closed, by a request or from outside: what the blur put aside ends with it. */
	closed = (): void => {
		this.#blurredIndex = null;
	};

	/** The input took focus: an inline list highlights what the blur put aside, if still listed. */
	focused = (): void => {
		const combobox = this.#combobox;
		const index = this.#blurredIndex;
		this.#blurredIndex = null;
		if (combobox.inline && index !== null && index in combobox.values) {
			combobox.setIndices({ activeIndex: index });
		}
	};

	/**
	 * Escape on the input: a closed combobox empties its input and value. Returns whether the key
	 * stops propagating (not whether it was refused): it cleared something outside an inline list.
	 */
	escape = (
		input: KeyFacts,
		facts: ComboboxInputTextFacts,
		event: PlatformEvent<T, typeof REASONS.escapeKey>,
	): boolean => {
		const combobox = this.#combobox;
		const { interactive } = this.#view(facts);
		if (hasModifier(input) || !interactive || combobox.popup.mounted) {
			return false;
		}
		const multiple = combobox.mode === "multiple";
		const selected = combobox.selection.current;
		const empty = multiple && Array.isArray(selected) ? selected.length === 0 : selected === null;
		const details = createChangeEventDetails(REASONS.escapeKey, event);
		combobox.steps.setInputValue("", details);
		combobox.setSelectedValue(multiple ? [] : null, details);
		return !empty && !combobox.inline && !details.isPropagationAllowed;
	};

	/**
	 * Erasing in an empty input beside the chips removes the last rendered chip, else the last
	 * value. Returns whether it removed one.
	 */
	erase = (
		input: KeyFacts,
		facts: ComboboxInputTextFacts,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean => {
		const combobox = this.#combobox;
		const view = this.#view(facts);
		const selected = combobox.selection.current;
		if (
			hasModifier(input) ||
			!view.interactive ||
			view.hasText ||
			facts.chips === null ||
			!Array.isArray(selected) ||
			selected.length === 0
		) {
			return false;
		}
		const removal = facts.chips > 0 ? facts.chips - 1 : selected.length - 1;
		// The removed value may be the highlighted item.
		combobox.setIndices({ activeIndex: null, selectedIndex: null, event });
		combobox.setSelectedValue(
			selected.filter((_, index) => index !== removal),
			createChangeEventDetails(REASONS.none, event),
		);
		return true;
	};

	/**
	 * A press on a part around the input (its group, the chips): unless disabled, the input takes
	 * focus through `focusInput`, and the popup opens with `openOnInputClick`.
	 */
	pressAround = (
		event: PlatformEvent<T, typeof REASONS.inputPress>,
		focusInput: () => void,
	): void => {
		const combobox = this.#combobox;
		if (combobox.disabled) {
			return;
		}
		focusInput();
		if (combobox.openOnInputClick) {
			combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.inputPress, event));
		}
	};
}
