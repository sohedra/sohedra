import { untrack } from "svelte";

import {
	type AnyPlatformEvent,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	type Scheduler,
} from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type {
	ComboboxClearState,
	ComboboxRootChangeEventDetails,
	ComboboxSelectionMode,
} from "./combobox-types.js";

/** The Combobox.Clear props the store reads. */
export interface ComboboxClearStoreProps {
	/** The `disabled` prop. */
	readonly disabled: boolean;
}

/** A combobox, as its clear button reads and drives it. The names are the store's own. */
export interface ComboboxClearComboboxPort<T extends PlatformTypes> {
	readonly disabled: boolean;
	readonly readOnly: boolean;
	readonly open: boolean;
	readonly mode: ComboboxSelectionMode;
	/** The input value as text. */
	readonly inputText: string;
	/** The selected value. */
	readonly value: unknown;
	/** Proposes `next` as the input value. */
	setInputValue(next: string, details: ComboboxRootChangeEventDetails<T>): void;
	/** Proposes `next` as the selected value. */
	setSelectedValue(next: unknown, details: ComboboxRootChangeEventDetails<T>): boolean;
	/** Clears the highlight, and with `selectedIndex` the selected index. */
	setIndices(indices: {
		activeIndex: null;
		selectedIndex?: null;
		event?: AnyPlatformEvent<T> | undefined;
	}): void;
}

/** What a clear button is given once, when it is built. */
export interface ComboboxClearStoreDeps<T extends PlatformTypes> {
	/** The combobox it clears. */
	readonly combobox: ComboboxClearComboboxPort<T>;
	/** The platform's scheduler, which times the button's exit. */
	readonly scheduler: Scheduler;
}

/**
 * Combobox.Clear: whether there is something to clear (the input text of an autocomplete, else
 * the selection), its own enter and exit transition, and the press that clears it all.
 */
export class ComboboxClearStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxClearStoreProps;
	readonly #combobox: ComboboxClearComboboxPort<T>;

	// 2. Owned objects
	/** Whether the button is mounted and where its transition is. */
	readonly presence: Presence;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the button ignores user interaction: its own prop, or its combobox's. */
	readonly disabled: boolean = $derived.by(() => this.#combobox.disabled || this.#props().disabled);
	/** Whether the part takes the user's changes. */
	readonly interactive: boolean = $derived.by(() => !this.disabled && !this.#combobox.readOnly);
	/** Whether there is something to clear. */
	readonly visible: boolean = $derived.by(() => {
		const combobox = this.#combobox;
		const value = combobox.value;
		if (combobox.mode === "none") {
			return combobox.inputText !== "";
		}
		return combobox.mode === "single" ? value != null : Array.isArray(value) && value.length > 0;
	});
	/** The Clear part's state. */
	readonly state: ComboboxClearState = $derived.by(() => ({
		open: this.#combobox.open,
		disabled: this.disabled,
		visible: this.visible,
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. */
	constructor(props: () => ComboboxClearStoreProps, deps: ComboboxClearStoreDeps<T>) {
		this.#props = props;
		this.#combobox = deps.combobox;
		this.presence = new Presence(() => ({ open: this.visible }), { scheduler: deps.scheduler });
	}

	// 4. Intents
	/**
	 * The button was pressed: clears the input text, the selection and the highlight. Refused
	 * while disabled or read-only; returns whether it cleared.
	 */
	press = (event: PlatformEvent<T, typeof REASONS.clearPress>): boolean =>
		untrack(() => {
			const combobox = this.#combobox;
			if (!this.interactive) {
				return false;
			}
			combobox.setInputValue("", createChangeEventDetails(REASONS.clearPress, event));
			if (combobox.mode === "none") {
				combobox.setIndices({ activeIndex: null, event });
				return true;
			}
			const empty = Array.isArray(combobox.value) ? [] : null;
			combobox.setSelectedValue(empty, createChangeEventDetails(REASONS.clearPress, event));
			combobox.setIndices({ activeIndex: null, selectedIndex: null, event });
			return true;
		});

	// 5. Lifetime
	/** Starts the presence. Called once by Combobox.Clear. */
	connect(): void {
		this.presence.connect();
	}
}
