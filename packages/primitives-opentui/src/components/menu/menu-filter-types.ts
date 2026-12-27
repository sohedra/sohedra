// The props and types of Menu's filter parts: FilterProvider, Input, Clear, Empty and `Menu.useFilter`.

import type { TextFilter } from "@sohedra/primitives-core/foundation/filter";
import type {
	MenuClearState,
	MenuEmptyState,
	MenuFilterProviderChangeEventDetails as PlatformMenuFilterProviderChangeEventDetails,
	MenuInputState,
} from "@sohedra/primitives-core/menu";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { TextFilterOptions } from "../../foundation/filter/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	MenuClearState,
	MenuEmptyState,
	MenuFilterProviderChangeEventReason,
	MenuFilterProviderState,
	MenuInputState,
} from "@sohedra/primitives-core/menu";

/**
 * The details of a filter query change, with `cancel()` to refuse it.
 */
export type MenuFilterProviderChangeEventDetails =
	PlatformMenuFilterProviderChangeEventDetails<OpenTUITypes>;

/** The props of Menu.FilterProvider. */
export interface MenuFilterProviderProps {
	/**
	 * Function used to match items against the query. Receives each item's `label` (or its rendered
	 * text) and the trimmed query, and keeps the item when it returns `true`. By default, items
	 * match when they contain the query, ignoring case, accents, and punctuation. Pass `null` when
	 * rendering filtered items yourself.
	 */
	filter?: ((text: string, query: string) => boolean) | null | undefined;
	/**
	 * Whether filtering highlights the first matching item automatically.
	 * - `true`: highlight it while the query is not empty.
	 * - `'always'`: highlight it even when the query is empty.
	 *
	 * With either value, the arrow keys wrap within the list rather than returning to the input, and with
	 * `'always'` a pointer highlight stays when the pointer leaves.
	 * @default false
	 */
	autoHighlight?: boolean | "always" | undefined;
	/** The locale the default `filter` uses for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The uncontrolled filter query when the menu is initially rendered. To render a controlled
	 * query, use the `value` prop instead.
	 */
	defaultValue?: string | undefined;
	/**
	 * The filter query. Use when controlled.
	 * Once the popup finishes closing, `onValueChange` is called with an empty query; to keep the
	 * query, call `eventDetails.cancel()` when the reason is `popup-close`.
	 */
	value?: string | undefined;
	/** Event handler called when the filter query changes. */
	onValueChange?:
		| ((value: string, eventDetails: MenuFilterProviderChangeEventDetails) => void)
		| undefined;
	/** The `<Menu.Root>` or `<Menu.SubmenuRoot>` to make filterable. */
	children?: Snippet | undefined;
}

/** The props of Menu.Input. */
export interface MenuInputProps extends Omit<
	SohedraComponentProps<OpenTUIElements["input"], MenuInputState>,
	"value" | "focusable"
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Menu.Clear. */
export interface MenuClearProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	MenuClearState
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Menu.Empty. */
export interface MenuEmptyProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MenuEmptyState
> {}

/**
 * The text filters `Menu.useFilter` returns, for a filterable select's `filter`: whether an item
 * holds the query anywhere (`contains`), at its start (`startsWith`) or at its end (`endsWith`).
 */
export type MenuFilter = TextFilter;

/** The options of `Menu.useFilter`: the collator's, and its locale. */
export type MenuFilterOptions = TextFilterOptions;
