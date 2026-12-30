import type {
	FilterInputModality,
	FilterItemFacts,
	FilterKeyAction,
	FilterMatches,
} from "@sohedra/primitives-core/foundation/filter";
import type { KeyFacts, PlatformEvent, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { PressEvent } from "../button/index.js";
import type { OpenTUITypes, Props } from "../kernel/index.js";

/** The options of a text filter: the collator's, and its locale. */
export interface TextFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
}

/** Where the caret is in a filter's text. */
export interface FilterCaret {
	readonly atStart: boolean;
	readonly atEnd: boolean;
}

/** What `useFilterInput` reads of the list it filters: a Select's or a Menu's filter. */
export interface FilterInputView {
	readonly query: { readonly shown: string };
	readonly modality: Pick<FilterInputModality, "keyDown" | "pointer" | "blurred">;
	/** What a key does while the field has the keyboard. */
	keyAction(input: KeyFacts, hasText: boolean, caret: FilterCaret): FilterKeyAction;
	/** The user changed the text. */
	edit(text: string, event: PlatformEvent<OpenTUITypes, typeof REASONS.inputChange>): void;
	inputFocused(fromItem: boolean, refocusing: boolean): void;
	setInputElement(element: OpenTUIElement | null): void;
}

/** What the part tells `useFilterInput`, from its options function. */
export interface FilterInputOptions {
	/** Whether the field takes nothing from the user. */
	readonly disabled: boolean;
	/** Does what a key asks of the list. */
	readonly onAction: (action: FilterKeyAction, event: PressEvent) => void;
}

/** What `useFilterInput` returns, for the field. */
export interface FilterInput {
	readonly props: Props;
}

/** The matches of a list that filters, as an item of it reads them. */
export type FilterItemsView = Pick<FilterMatches, "join" | "isVisible">;

/** What an item tells `useFilterItem`: its name, its group and whether it stays anyway. */
export type FilterItemOptions = FilterItemFacts;

/** What `useFilterItem` returns. */
export interface FilterItem {
	/** Whether the query keeps the item. */
	readonly isMatched: boolean;
}
