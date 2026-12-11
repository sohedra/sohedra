import type { ListOrientation } from "../collection/index.js";
import type {
	LocaleService,
	REASONS,
	PlatformTypes,
	ChangeEventDetails,
	Bound,
	PlatformEvent,
} from "../kernel/index.js";

/** What a filter input's modality reads. */
export interface FilterInputModalityProps {
	/** Whether the popup is open. */
	readonly open: boolean;
	/** Whether the keyboard opened the popup, so the input starts with its focus ring. */
	readonly openedByKeyboard: boolean;
	/** Whether an item is highlighted. */
	readonly hasHighlight: boolean;
}

/** What a key does while a filter input owns the keyboard. */
export type FilterKeyAction =
	/** Native text editing in the input; list navigation and the keys of parents stay out of it. */
	| "edit"
	/** The list's navigation handles the key. */
	| "navigate"
	/** A vertical arrow enters a horizontal list from the input. */
	| "enter-list"
	/** The highlighted item handles the key, which opens or closes its submenu. */
	| "submenu"
	/** The highlighted item is activated. */
	| "activate"
	/** The key does nothing, not even its default action. */
	| "block"
	/** The popup closes and focus returns to where it came from. */
	| "close"
	/** The key belongs to an input method's composition or leaves the popup (Tab). */
	| "ignore";

/** What a filter's key table reads besides the key. */
export interface FilterKeyFacts {
	/** The axes the list's arrows move along. */
	readonly orientation: ListOrientation;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
	/** Whether an item is highlighted. */
	readonly hasHighlight: boolean;
	/** Whether the highlighted item opens a submenu. */
	readonly highlightOpensSubmenu: boolean;
	/** Whether the input has text. */
	readonly hasText: boolean;
	/** Whether the caret is at the start of the text; a list that leaves it unset ignores the caret. */
	readonly caretAtStart?: boolean | undefined;
	/** Whether the caret is at the end of the text. */
	readonly caretAtEnd?: boolean | undefined;
}

/** Matches an item against a query; `itemToString` turns an item into its text. */
export type TextMatch = <Item>(
	item: Item,
	query: string,
	itemToString?: (item: Item) => string,
) => boolean;

/** The three ways a text filter matches an item: the query anywhere, at the start, or at the end. */
export interface TextFilter {
	/** Whether the item's text holds the query anywhere. */
	readonly contains: TextMatch;
	/** Whether the item's text starts with the query. */
	readonly startsWith: TextMatch;
	/** Whether the item's text ends with the query. */
	readonly endsWith: TextMatch;
}

/** Matches an item's text against the trimmed query. */
export type FilterMatch = (text: string, query: string) => boolean;

/** What an item of a filterable list tells the matches, once it joins. */
export interface FilterItemFacts {
	/** The item's text: its label, else the text it renders; `undefined` while it renders none. */
	text(): string | undefined;
	/** The group the item is in, which hides once none of its items match; `null` for none. */
	readonly group: object | null;
	/** Whether the item stays rendered though the query drops it, keeping its group shown. */
	retained?(): boolean;
}

/** The filter props the matches read. */
export interface FilterMatchesProps {
	/** Whether the popup is open. */
	readonly open: boolean;
	/** The query the items are matched by. */
	readonly query: string;
	/** The match: `undefined` for the locale's, `null` when the app filters the items itself. */
	readonly filter: FilterMatch | null | undefined;
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always";
	/** The locale the default match compares in; the platform's when unset. */
	readonly locale: unknown;
}

/** The list a filter's matches highlight in, as they read it. Its names are a list store's own. */
export interface FilterMatchesListView {
	/** Whether the list is in the document. */
	readonly mounted: boolean;
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** The rendered items by index. */
	readonly elements: readonly unknown[];
	/** Highlights the item at `index`, or none. */
	setActiveIndex(index: number | null): void;
}

/** What a filter's matches are given once. */
export interface FilterMatchesDeps {
	/** The list the matches highlight in. */
	readonly list: FilterMatchesListView;
	/** The platform's locale service, for the default match. */
	readonly locale: LocaleService;
}

// The last matching: the items it looked at and those that matched.
export interface FilterResult {
	readonly evaluated: ReadonlySet<FilterItemFacts>;
	readonly visible: ReadonlySet<FilterItemFacts>;
}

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
export interface FilterQueryPopupView {
	readonly open: boolean;
	/** Whether the popup is in the document, through its exit too. */
	readonly mounted: boolean;
}

/** What a query is given once. */
export interface FilterQueryDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<string | undefined>;
	/** The popup whose input edits the query. */
	readonly popup: FilterQueryPopupView;
	/** The platform's event for a change no event caused: the clear after a close. */
	readonly closeEvent: () => PlatformEvent<T, typeof REASONS.none>;
}
