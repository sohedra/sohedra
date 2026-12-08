import { watch } from "../kernel/index.js";

/** What a filter input's modality reads. */
export interface FilterInputModalityProps {
	/** Whether the popup is open. */
	readonly open: boolean;
	/** Whether the keyboard opened the popup, so the input starts with its focus ring. */
	readonly openedByKeyboard: boolean;
	/** Whether an item is highlighted. */
	readonly hasHighlight: boolean;
}

/**
 * Whether a filter input shows its focus ring: while it has focus, unless the keyboard last moved
 * the highlight onto an item. Each opening starts from the input that opened it, since the
 * keyboard may have been used between two pointer openings.
 */
export class FilterInputModality {
	// 1. Inputs
	readonly #props: () => FilterInputModalityProps;

	// 2. Owned objects
	#focusVisible = $state(false);
	#keyboard = $state(false);

	// 3. State
	/** Whether the input shows its focus ring (`data-highlighted`). */
	readonly highlighted: boolean = $derived.by(
		() => this.#focusVisible && (!this.#keyboard || !this.#props().hasHighlight),
	);

	/** Pure: reads the props once, for the opening the input starts in. */
	constructor(props: () => FilterInputModalityProps) {
		this.#props = props;
		this.#focusVisible = props().openedByKeyboard;
		this.#keyboard = props().openedByKeyboard;
	}

	// 4. Intents
	/** The input took focus. */
	focused = (): void => {
		this.#focusVisible = true;
	};

	/** The input lost focus. */
	blurred = (): void => {
		this.#focusVisible = false;
	};

	/** A key went down in the input: the keyboard leads. */
	keyDown = (): void => {
		this.#keyboard = true;
	};

	/** The pointer went down on, entered or moved over the input or the list: it leads. */
	pointer = (): void => {
		this.#keyboard = false;
	};

	// 5. Lifetime
	/**
	 * Follows how the popup opened: a keyboard opening shows the focus ring, and each opening
	 * starts from its own input. Called once by the owner's `connect()`.
	 */
	connect(): void {
		// Before the update renders, so an opening's input shows the right ring at once.
		watch.pre(
			[() => this.#props().open, () => this.#props().openedByKeyboard],
			([open, byKeyboard], [wasOpen, wasByKeyboard]) => {
				if (byKeyboard !== wasByKeyboard) {
					this.#focusVisible = byKeyboard;
					this.#keyboard = byKeyboard;
				} else if (open && !wasOpen) {
					this.#keyboard = byKeyboard;
				}
			},
			{ lazy: true },
		);
	}
}
