import { untrack } from "svelte";

import {
	type Bound,
	callUser,
	Controllable,
	type PlatformTypes,
	type Scheduler,
	watch,
} from "../../foundation/kernel/index.js";
import { stringifyAsLabel } from "../../foundation/list/index.js";
import { autocompleteShowsHighlight } from "./combobox-rules.js";
import type {
	AutocompleteMode,
	ComboboxInputValue,
	ComboboxRootChangeEventDetails,
} from "./combobox-types.js";

/** The Autocomplete.Root props the value reads. The `value` binding is one of the deps. */
export interface ComboboxAutocompleteValueProps<T extends PlatformTypes> {
	/** The input value the autocomplete starts with while `value` is unset. */
	readonly defaultValue: unknown;
	/** Called with a proposed input value; it may cancel a value the owner holds. */
	readonly onValueChange:
		| ((value: string, details: ComboboxRootChangeEventDetails<T>) => void)
		| undefined;
	/** How the autocomplete filters its list and completes the input. */
	readonly mode: AutocompleteMode | undefined;
	/** Whether the user may not edit the input. */
	readonly readOnly: boolean | undefined;
	/** Turns a highlighted item into the text the input completes to. */
	readonly itemToStringValue: ((item: unknown) => string) | undefined;
}

/** What the value is given once, by its combobox. */
export interface ComboboxAutocompleteValueDeps {
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The platform's scheduler: an owner's new value drops completions until the update settles. */
	readonly scheduler: Scheduler;
}

// An input's value is text, a number, or a multiple select's strings; anything else shows empty.
function isInputValue(value: unknown): value is ComboboxInputValue {
	return typeof value === "string" || typeof value === "number" || Array.isArray(value);
}

/**
 * An autocomplete's input value and its inline completion: the value (the owner's, or kept here),
 * and the highlighted item's label the input shows meanwhile in `inline` and `both` modes.
 */
export class ComboboxAutocompleteValue<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxAutocompleteValueProps<T>;
	readonly #source: Bound<unknown>;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	readonly #value: Controllable<unknown>;
	/** The highlighted item's label shown in the input, `""` while none is. */
	#inline = $state("");
	/**
	 * What `value` read back after the autocomplete last wrote its own value there, `null` once the
	 * owner wrote one: a write to an unbound `value` stays local and reads back as given.
	 */
	#ownWrite: { readonly value: unknown } | null = $state.raw(null);
	// Bookkeeping nothing renders: an owner's value arrived in this update, whose highlights
	// complete nothing.
	#ownerWrote = false;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The `mode` prop. */
	readonly mode: AutocompleteMode = $derived.by(() => this.#props().mode ?? "list");
	/** Whether the input shows the highlighted item; `readOnly` prevents it. */
	readonly showsHighlight: boolean = $derived.by(() =>
		autocompleteShowsHighlight(this.mode, this.#props().readOnly ?? false),
	);
	/**
	 * Whether the owner holds the value: `value` is given (`null` reads as empty) and isn't the
	 * autocomplete's own write read back. An owner whose value starts `undefined` holds it from its
	 * first write; a binding only the autocomplete writes stays uncontrolled.
	 */
	readonly controlled: boolean = $derived.by(() => {
		const value = this.#source.value;
		const own = this.#ownWrite;
		return value !== undefined && (own === null || !Object.is(value, own.value));
	});
	/** The typed value: the owner's, else the one kept here. */
	readonly current: ComboboxInputValue = $derived.by(() => {
		const value = this.#value.current;
		return isInputValue(value) ? value : "";
	});
	/** What the input shows: the inline completion while there is one, else the value. */
	readonly inputValue: ComboboxInputValue = $derived.by(() =>
		this.showsHighlight && this.#inline !== "" ? this.#inline : this.current,
	);
	/** The typed text the items are filtered by. */
	readonly query: string = $derived.by(() => String(this.current).trim());

	/** Pure: reads no context. */
	constructor(props: () => ComboboxAutocompleteValueProps<T>, deps: ComboboxAutocompleteValueDeps) {
		this.#props = props;
		this.#source = deps.value;
		this.#scheduler = deps.scheduler;
		this.#value = new Controllable<unknown>({
			source: deps.value,
			default: () => props().defaultValue ?? "",
			name: "Autocomplete",
			state: "value",
			// As a text input's `bind:value`, an unset binding stays unset until the text changes.
			writeInitial: false,
		});
	}

	// 4. Commands
	/**
	 * The input proposes `next`: the inline completion ends. An owner's value goes through
	 * `onValueChange` first. Without one, a value `onValueChange` writes makes the owner hold it;
	 * else the autocomplete keeps the new value, even when `onValueChange` canceled.
	 */
	valueChange = (next: string, details: ComboboxRootChangeEventDetails<T>): void => {
		untrack(() => {
			this.#inline = "";
			const onValueChange = this.#props().onValueChange;
			if (this.controlled) {
				this.#value.set(next, details, (value, eventDetails) =>
					callUser(onValueChange, String(value), eventDetails),
				);
				return;
			}
			const before = this.#source.value;
			callUser(onValueChange, next, details);
			if (!Object.is(this.#source.value, before)) {
				this.#ownWrite = null;
				return;
			}
			this.#writeOwn(next);
		});
	};

	/**
	 * The list highlighted `item` by a key or automatically, or none: the input shows the item's
	 * label while the mode completes inline.
	 */
	highlighted = (item: unknown): void => {
		if (this.#ownerWrote) {
			return;
		}
		untrack(() => {
			this.#inline =
				this.showsHighlight && item != null
					? stringifyAsLabel(item, this.#props().itemToStringValue)
					: "";
		});
	};

	/**
	 * Writes a value the input already shows without `onValueChange` (a form reset, or text typed
	 * before hydration); the inline completion ends.
	 */
	assign = (next: unknown): void => {
		untrack(() => {
			this.#inline = "";
			if (this.controlled) {
				this.#value.assign(next ?? "");
			} else {
				this.#writeOwn(next ?? "");
			}
		});
	};

	// Writes the autocomplete's own value and remembers what `value` reads back.
	#writeOwn(next: unknown): void {
		this.#value.assign(next);
		this.#ownWrite = { value: this.#source.value };
	}

	// 5. Lifetime
	/** Development warnings, and the end of a completion the owner overrides. */
	connect(): void {
		this.#value.connect();
		// An owner's new value, or inline completion turning off, drops the completion.
		let mounted = false;
		watch([() => this.#source.value, () => this.controlled, () => this.showsHighlight], () => {
			if (this.controlled || !this.showsHighlight) {
				this.#inline = "";
			}
			// A highlight the same update reports later (the list settling) completes nothing either.
			const changed = mounted;
			mounted = true;
			if (changed && this.controlled && !this.#ownerWrote) {
				this.#ownerWrote = true;
				this.#scheduler.microtask(() => {
					this.#ownerWrote = false;
				});
			}
		});
	}
}
