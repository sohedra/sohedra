// Tells the app which item a popup list highlights, each time that changes, with the input that
// moved the highlight as its reason.
import {
	type AnyPlatformEvent,
	createGenericEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";
import { compareItemEquality } from "./list-selection-rules.js";
import type {
	HighlightModality,
	ListHighlightReason,
	ListHighlightReportProps,
	ListHighlightReportDeps,
} from "./list-types.js";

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
	#input: HighlightModality = undefined;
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
	moved = (input: HighlightModality, event: AnyPlatformEvent<T> | undefined): void => {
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
