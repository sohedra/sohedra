import { untrack } from "svelte";

import {
	type Bound,
	callUser,
	Controllable,
	type PlatformTypes,
} from "../../foundation/kernel/index.js";
import type {
	ComboboxInputValue,
	ComboboxQueryProps,
	ComboboxRootChangeEventDetails,
} from "./combobox-types.js";

/** What the query reads of its combobox. The names are the combobox store's own. */
export interface ComboboxQueryView {
	readonly open: boolean;
}

/** What the query is given once, by its combobox. */
export interface ComboboxQueryDeps {
	/** The component's name, for its development warnings. */
	readonly name: string;
	/** The input value's binding. */
	readonly value: Bound<ComboboxInputValue | undefined>;
	/** The combobox it belongs to. */
	readonly combobox: ComboboxQueryView;
	/** The single selection's label, the input's first value without one of its own. */
	readonly selectedLabel: () => string;
}

/**
 * A combobox's input value and the query it filters by: the text the input shows, the query
 * frozen while the popup closes so the list doesn't change during the exit animation, and whether
 * the user changed the query since the popup opened (the input then no longer just shows the
 * selection).
 */
export class ComboboxQuery<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxQueryProps<T>;
	readonly #combobox: ComboboxQueryView;

	// 2. Owned objects
	readonly #value: Controllable<ComboboxInputValue>;
	#closeQuery: string | null = $state(null);
	#changedAfterOpen = $state(false);

	/** Whether the Root was given an input value: the input then doesn't follow the selected label. */
	readonly hasInputValue: boolean;
	/** The input's first value: the default, else the single selection's label. */
	readonly initialValue: string;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The input value. */
	readonly current: ComboboxInputValue = $derived.by(() => this.#value.current);
	/** The input value as text. */
	readonly text: string = $derived.by(() => String(this.current));
	/** The query: the input value trimmed, or the frozen query while the popup is closed. */
	readonly query: string = $derived.by(() =>
		!this.#combobox.open && this.#closeQuery !== null ? this.#closeQuery : this.text.trim(),
	);

	/** Pure: reads its first value. */
	constructor(props: () => ComboboxQueryProps<T>, deps: ComboboxQueryDeps) {
		this.#props = props;
		this.#combobox = deps.combobox;
		const { value } = deps;
		this.hasInputValue = value.value !== undefined || props().defaultInputValue !== undefined;
		const defaultValue = props().defaultInputValue;
		this.initialValue = this.hasInputValue ? String(defaultValue ?? "") : deps.selectedLabel();
		const initial = this.hasInputValue ? (defaultValue ?? "") : this.initialValue;
		this.#value = new Controllable<ComboboxInputValue>({
			source: value,
			default: () => initial,
			name: deps.name,
			state: "inputValue",
			// As a text input's `bind:value`, an unset binding stays unset until the text changes.
			writeInitial: false,
		});
	}

	/** The query frozen while the popup closes, `null` while none is. */
	get closeQuery(): string | null {
		return this.#closeQuery;
	}

	/** Whether the user changed the query since the popup opened. */
	get changedAfterOpen(): boolean {
		return this.#changedAfterOpen;
	}

	// 4. Commands
	/**
	 * Proposes `next`: `onInputValueChange` first, which may cancel; the value is stored unless it
	 * did. Returns whether it wasn't canceled.
	 */
	set = (next: string, details: ComboboxRootChangeEventDetails<T>): boolean => {
		untrack(() =>
			this.#value.set(next, details, (value, eventDetails) =>
				callUser(this.#props().onInputValueChange, String(value), eventDetails),
			),
		);
		return !details.isCanceled;
	};

	/** A form reset: back to the default without `onInputValueChange`. */
	reset = (): void => {
		this.#value.reset();
	};

	/** Writes a value the input already shows, without `onInputValueChange`. */
	assign = (next: ComboboxInputValue): void => {
		this.#value.assign(next);
	};

	/** Freezes the query (`null` releases it). */
	setCloseQuery = (query: string | null): void => {
		this.#closeQuery = query;
	};

	/** The user changed the query since the popup opened, or the opening starts over. */
	setChangedAfterOpen = (changed: boolean): void => {
		this.#changedAfterOpen = changed;
	};

	// 5. Lifetime
	/** Development warnings. Called once by the combobox store's `connect()`. */
	connect(): void {
		this.#value.connect();
	}
}
