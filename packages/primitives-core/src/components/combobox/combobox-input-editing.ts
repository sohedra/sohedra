import {
	createChangeEventDetails,
	type KeyFacts,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { MoveInput } from "../../foundation/move/index.js";
import { comboboxInputEnter, comboboxInputMove, comboboxInputSpace } from "./combobox-rules.js";
import type {
	ComboboxInputEditingView,
	ComboboxInputKeyView,
	ComboboxInputMove,
	ComboboxInputPress,
	ComboboxInputTextFacts,
} from "./combobox-types.js";

/**
 * What the keys on Combobox.Input do to its combobox: Escape clears a closed one, erasing reaches
 * the chips, Enter and Space press the highlight; and a press around the input focuses it.
 */
export class ComboboxInputEditing<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #combobox: ComboboxInputEditingView<T>;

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

	// 4. Intents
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

	/**
	 * Escape on the input: a closed combobox empties its input and value. Returns whether the key
	 * stops here: it had something to clear, outside an inline list, and the owner kept it.
	 */
	escape = (
		input: KeyFacts,
		facts: ComboboxInputTextFacts,
		event: PlatformEvent<T, typeof REASONS.escapeKey>,
	): boolean => {
		const combobox = this.#combobox;
		const { interactive } = this.#view(facts);
		const modified = input.shiftKey || input.ctrlKey || input.altKey || input.metaKey;
		if (modified || !interactive || combobox.popup.mounted) {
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
		const modified = input.shiftKey || input.ctrlKey || input.altKey || input.metaKey;
		const selected = combobox.selection.current;
		if (
			modified ||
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
