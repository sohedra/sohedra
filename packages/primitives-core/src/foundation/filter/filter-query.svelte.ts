import {
	Controllable,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";
import type {
	FilterQueryChangeDetails,
	FilterQueryProps,
	FilterQueryPopupView,
	FilterQueryDeps,
} from "./filter-types.js";

/**
 * The query of a filterable popup's input: its edits, and its life across a close. A closing popup
 * keeps showing the query it closed with, since its input is still on screen, and clears it with
 * `popup-close` once it has unmounted, or at once when it reopens first.
 */
export class FilterQuery<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FilterQueryProps<T>;
	readonly #popup: FilterQueryPopupView;
	readonly #closeEvent: () => PlatformEvent<T, typeof REASONS.none>;

	// 2. Owned objects
	readonly #value: Controllable<string>;
	#closeQuery: string | null = $state(null);
	#edited = $state(false);
	// Bookkeeping nothing renders: a close left a clear to make once the popup unmounts.
	#clearPending = false;

	// 3. State
	/** The query: the binding's, or the query's own while it is unset. */
	get value(): string {
		return this.#value.current;
	}
	/** The query the input shows and the items are matched by: the last one while closing. */
	get shown(): string {
		return !this.#popup.open && this.#closeQuery !== null ? this.#closeQuery : this.#value.current;
	}
	/** Whether the user changed the query since the popup opened. */
	get edited(): boolean {
		return this.#edited;
	}

	/** Pure: reads the binding once, for the initial query. */
	constructor(props: () => FilterQueryProps<T>, deps: FilterQueryDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		this.#closeEvent = deps.closeEvent;
		this.#value = new Controllable<string>({
			source: deps.value,
			default: () => props().defaultValue ?? "",
			name: "FilterProvider",
			state: "value",
		});
	}

	// Proposes `next`; returns whether the app let it through (a binding may still keep its own).
	#change(next: string, details: FilterQueryChangeDetails<T>): boolean {
		this.#value.set(next, details, this.#props().onValueChange);
		if (details.isCanceled) {
			return false;
		}
		if (details.reason !== REASONS.popupClose) {
			this.#edited = true;
		}
		return true;
	}

	// The clear a close left, now that the popup unmounted or reopened.
	#settle(): void {
		this.#clearPending = false;
		if (this.#value.current !== "") {
			this.#change("", createChangeEventDetails(REASONS.popupClose, this.#closeEvent()));
		}
	}

	// 4. Intents
	/**
	 * The input's text changed to `text`: `input-clear` when it is empty. Ignored while the popup
	 * closes, whose input still shows the query it closed with. Returns whether the app let it through.
	 */
	edit = (text: string, event: PlatformEvent<T, typeof REASONS.inputChange>): boolean => {
		if (!this.#popup.open) {
			return false;
		}
		const reason = text === "" ? REASONS.inputClear : REASONS.inputChange;
		return this.#change(text, createChangeEventDetails(reason, event));
	};

	/** The clear button was pressed. Returns whether the app let it through. */
	clear = (event: PlatformEvent<T, typeof REASONS.clearPress>): boolean =>
		this.#change("", createChangeEventDetails(REASONS.clearPress, event));

	/**
	 * An item press toggled an item of a multiple list: a query with text clears, as `input-clear`
	 * with `isItemPress`. Returns whether it cleared.
	 */
	clearAfterItemPress = (event: PlatformEvent<T, typeof REASONS.inputClear>): boolean => {
		if (this.#value.current.trim() === "") {
			return false;
		}
		const details = createChangeEventDetails<
			typeof REASONS.inputClear,
			{ isItemPress: boolean },
			T
		>(REASONS.inputClear, event, undefined, { isItemPress: true });
		return this.#change("", details);
	};

	// 5. Lifetime
	/**
	 * The close-query timing: a close keeps the query on show, and its clear waits for the unmount,
	 * a reopening or the owner's end. Called once by the owner's `connect()`, before the list's
	 * navigation connects, so an opening resets `edited` before the list reads it.
	 */
	connect(): void {
		this.#value.connect();
		const popup = this.#popup;
		// Before the update renders, so an opening's list sees it unedited. A close holds the query
		// until the popup unmounts or reopens; the held query is a source for a close without exit.
		watch.pre(
			[() => popup.open, () => popup.mounted, () => this.#closeQuery],
			([open, mounted], [wasOpen]) => {
				if (open && !wasOpen) {
					this.#edited = false;
				}
				const value = this.#value.current;
				if (wasOpen && !open && value !== "") {
					this.#clearPending = true;
					this.#closeQuery = value;
				} else if ((open || !mounted) && this.#closeQuery !== null) {
					this.#closeQuery = null;
					this.#settle();
				}
			},
			{ lazy: true },
		);
		// A clear the close left is made before the owner goes away.
		$effect(() => () => {
			if (this.#clearPending) {
				this.#settle();
			}
		});
	}
}
