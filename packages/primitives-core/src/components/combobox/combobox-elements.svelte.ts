import type { PlatformTypes } from "../../foundation/kernel/index.js";

/** Which hidden dismiss button of a modal popup: before its content, or after it. */
export type ComboboxDismissPosition = "start" | "end";

/**
 * The elements a combobox's parts find each other with, and where the input sits: inside the
 * popup (a trigger opens it) or outside (it anchors the popup).
 */
export class ComboboxElements<T extends PlatformTypes = PlatformTypes> {
	// 2. Owned objects
	#trigger: T["element"] | null = $state.raw(null);
	#input: T["element"] | null = $state.raw(null);
	#inputGroup: T["element"] | null = $state.raw(null);
	#list: T["element"] | null = $state.raw(null);
	#chips: T["element"] | null = $state.raw(null);
	#clear: T["element"] | null = $state.raw(null);
	#empty: T["element"] | null = $state.raw(null);
	#hiddenInput: T["element"] | null = $state.raw(null);
	#startDismiss: T["element"] | null = $state.raw(null);
	#endDismiss: T["element"] | null = $state.raw(null);
	#inputInsidePopup: boolean | null = $state(null);
	#triggerReference = $state(false);

	// 3. State
	/** Whether the input is rendered inside the popup (or inline); `true` before any input. */
	readonly inputInsidePopup: boolean = $derived(this.#inputInsidePopup ?? true);
	/**
	 * The element the popup is anchored to and that owns it: the trigger while the input is inside
	 * the popup (or a trigger press made it the reference), else the input.
	 */
	readonly reference: T["element"] | null = $derived(
		this.inputInsidePopup || this.#triggerReference ? this.#trigger : this.#input,
	);

	/** Combobox.Trigger's element. */
	get trigger(): T["element"] | null {
		return this.#trigger;
	}

	/** Combobox.Input's element. */
	get input(): T["element"] | null {
		return this.#input;
	}

	/** Combobox.InputGroup's element. */
	get inputGroup(): T["element"] | null {
		return this.#inputGroup;
	}

	/** Combobox.List's element. */
	get list(): T["element"] | null {
		return this.#list;
	}

	/** Combobox.Chips' element. */
	get chips(): T["element"] | null {
		return this.#chips;
	}

	/** Combobox.Clear's element. */
	get clear(): T["element"] | null {
		return this.#clear;
	}

	/** Combobox.Empty's element. */
	get empty(): T["element"] | null {
		return this.#empty;
	}

	/** The hidden input that holds the value for forms. */
	get hiddenInput(): T["element"] | null {
		return this.#hiddenInput;
	}

	/** The hidden dismiss buttons a modal focus trap treats as inside the popup. */
	get dismissButtons(): readonly (T["element"] | null)[] {
		return [this.#startDismiss, this.#endDismiss];
	}

	// 4. Commands
	/** Combobox.Trigger's element, or `null` once it is gone. */
	setTrigger = (element: T["element"] | null): void => {
		this.#trigger = element;
	};

	/** Combobox.Input's element and where it sits, or `null` once it is gone. */
	setInput = (element: T["element"] | null, insidePopup: boolean): void => {
		if (element !== this.#input) {
			// A new input is the reference again, whatever a trigger press made it.
			this.#triggerReference = false;
		}
		this.#input = element;
		this.#inputInsidePopup = insidePopup;
	};

	/** Combobox.InputGroup's element, or `null` once it is gone. */
	setInputGroup = (element: T["element"] | null): void => {
		this.#inputGroup = element;
	};

	/** Combobox.List's element, or `null` once it is gone. */
	setList = (element: T["element"] | null): void => {
		this.#list = element;
	};

	/** Combobox.Chips' element, or `null` once it is gone. */
	setChips = (element: T["element"] | null): void => {
		this.#chips = element;
	};

	/** Combobox.Clear's element, or `null` once it is gone. */
	setClear = (element: T["element"] | null): void => {
		this.#clear = element;
	};

	/** Combobox.Empty's element, or `null` once it is gone. */
	setEmpty = (element: T["element"] | null): void => {
		this.#empty = element;
	};

	/** The hidden input's element, or `null` once it is gone. */
	setHiddenInput = (element: T["element"] | null): void => {
		this.#hiddenInput = element;
	};

	/** A hidden dismiss button's element, or `null` once it is gone. */
	setDismissButton = (position: ComboboxDismissPosition, element: T["element"] | null): void => {
		if (position === "start") {
			this.#startDismiss = element;
		} else {
			this.#endDismiss = element;
		}
	};

	/**
	 * A press on the trigger of an outside input makes the trigger the popup's reference until the
	 * open state changes, when the input is the reference again.
	 */
	referTrigger = (): void => {
		this.#triggerReference = true;
	};

	/** The open state changed: the input is the reference again. */
	forgetTriggerReference = (): void => {
		this.#triggerReference = false;
	};
}
