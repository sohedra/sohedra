// Tells the app which item a popup list highlights, each time that changes, with the input that
// moved the highlight as its reason.
import {
	type AnyPlatformEvent,
	createGenericEventDetails,
	type GenericEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";
import { compareItemEquality, type ItemEqualityComparer } from "./list-selection-rules.js";
import type { HighlightInput } from "./list-types.js";

/** Why the highlight changed: a key, the pointer, or another reason (an opening, a close). */
export type ListHighlightReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

/** The details of a highlight change: its reason and event, and the item's index (`-1` for none). */
export type ListHighlightDetails<T extends PlatformTypes = PlatformTypes> = GenericEventDetails<
	ListHighlightReason,
	{ index: number },
	T
>;

/** What a highlight report reads from its component's props. */
export interface ListHighlightReportProps<T extends PlatformTypes, Extra extends object> {
	/** Called with the highlighted item's value (`undefined` for none) each time it changes. */
	readonly onHighlight:
		| ((itemValue: unknown, details: GenericEventDetails<ListHighlightReason, Extra, T>) => void)
		| undefined;
	/** Whether two item values are the same item's: an equal value at the same index is no change. */
	readonly isItemEqualToValue: ItemEqualityComparer;
}

/** What a highlight report is given once, by the store that owns it. */
export interface ListHighlightReportDeps<T extends PlatformTypes, Extra extends object> {
	/** The highlight the component holds, and the item values by index. */
	readonly list: {
		readonly activeIndex: number | null;
		valueAt(index: number): unknown;
	};
	/** The platform's event for a change no event caused (an opening, a close). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/** The details' own fields for the item at `index` (`null` for none): Select's index, Menu's label. */
	readonly extra: (index: number | null) => Extra;
}

const REASON_BY_INPUT = {
	keyboard: REASONS.keyboard,
	pointer: REASONS.pointer,
} as const;

/**
 * A popup list's highlight report: the component tells it the input behind each move of its
 * highlight, and it calls `onHighlight` once the highlighted item changes, by index or by value.
 * An index whose item hasn't registered its value yet waits until it has.
 */
export class ListHighlightReport<
	T extends PlatformTypes = PlatformTypes,
	Extra extends object = { index: number },
> {
	readonly #props: () => ListHighlightReportProps<T, Extra>;
	readonly #deps: ListHighlightReportDeps<T, Extra>;
	// Bookkeeping nothing renders: the move the next report carries, and the last one reported.
	#input: HighlightInput = undefined;
	#event: AnyPlatformEvent<T> | undefined = undefined;
	#reportedIndex: number | null = null;
	#reportedValue: unknown = undefined;

	/** Pure: reads no context. */
	constructor(
		props: () => ListHighlightReportProps<T, Extra>,
		deps: ListHighlightReportDeps<T, Extra>,
	) {
		this.#props = props;
		this.#deps = deps;
	}

	/** The highlight is about to move by `input`: the next change reported carries it as its reason. */
	moved = (input: HighlightInput, event: AnyPlatformEvent<T> | undefined): void => {
		this.#input = input;
		this.#event = event;
	};

	// The highlight is on `index` (`null` for none), whose item holds `value`.
	#sync(index: number | null, value: unknown): void {
		if (index !== null && value === undefined) {
			return;
		}
		const comparer = this.#props().isItemEqualToValue;
		if (
			index === this.#reportedIndex &&
			compareItemEquality(value, this.#reportedValue, comparer)
		) {
			return;
		}
		const input = this.#input;
		const event = this.#event ?? this.#deps.changeEvent();
		this.#input = undefined;
		this.#event = undefined;
		this.#reportedIndex = index;
		this.#reportedValue = value;
		// A generic `T` hides that the event of each input is the platform's event for its reason.
		const details = createGenericEventDetails<ListHighlightReason, Extra, T>(
			input ? REASON_BY_INPUT[input] : REASONS.none,
			event as PlatformEvent<T, ListHighlightReason>,
			this.#deps.extra(index),
		);
		this.#props().onHighlight?.(value, details);
	}

	/** Reports the highlight as it changes. Called once by the store that owns the report. */
	connect(): void {
		const list = this.#deps.list;
		// The app hears of each highlighted item, also one another item moved into the same index.
		watch(
			[
				() => list.activeIndex,
				() => (list.activeIndex === null ? undefined : list.valueAt(list.activeIndex)),
			],
			([index, value]) => this.#sync(index, value),
		);
	}
}
