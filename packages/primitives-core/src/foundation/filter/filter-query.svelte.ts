import {
	type Bound,
	type ChangeEventDetails,
	Controllable,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";

/** Why a filter's query changed. */
export type FilterQueryChangeReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.clearPress
	| typeof REASONS.popupClose;

/** The details of a query change, with `cancel()` to refuse it. */
export type FilterQueryChangeDetails<T extends PlatformTypes> = ChangeEventDetails<
	FilterQueryChangeReason,
	{
		/** For `input-clear` in a multiple list: whether an item press cleared the query. */
		isItemPress?: boolean | undefined;
	},
	T
>;

/** The filter provider props the query reads. Its `value` binding is one of the deps. */
export interface FilterQueryProps<T extends PlatformTypes> {
	/** The query the popup starts with while `value` is unset. */
	readonly defaultValue: string | undefined;
	/** Called with a proposed query, before it is written; it may cancel the change. */
	readonly onValueChange:
		| ((value: string, details: FilterQueryChangeDetails<T>) => void)
		| undefined;
}

/** The popup a query filters, as the query reads it. */
export interface FilterQueryPopupPort {
	readonly open: boolean;
	/** Whether the popup is in the document, through its exit too. */
	readonly mounted: boolean;
}

/** What a query is given once. */
export interface FilterQueryDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<string | undefined>;
	/** The popup whose input edits the query. */
	readonly popup: FilterQueryPopupPort;
	/** The platform's event for a change no event caused: the clear after a close. */
	readonly closeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}

/**
 * The query of a filterable popup's input: its edits, and its life across a close. A closing popup
 * keeps showing the query it closed with, since its input is still on screen, and clears it with
 * `popup-close` once it has unmounted, or at once when it reopens first.
 */
export class FilterQuery<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FilterQueryProps<T>;
	readonly #popup: FilterQueryPopupPort;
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
