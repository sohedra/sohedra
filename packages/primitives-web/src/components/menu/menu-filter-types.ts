// The props and types of Menu's filter parts: FilterProvider, Input, List, Clear, Empty and
// `Menu.useFilter`.
import type {
	MenuClearState,
	MenuEmptyState,
	MenuFilterProviderChangeEventDetails as PlatformMenuFilterProviderChangeEventDetails,
	MenuInputState,
	MenuListState,
} from "@sohedra/primitives-core/menu";
import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements";

import type {
	NativeButtonProps,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

/** The details of a filter query change, with `cancel()` to refuse it. */
export type MenuFilterProviderChangeEventDetails =
	PlatformMenuFilterProviderChangeEventDetails<WebTypes>;

/** The props of Menu.FilterProvider. */
export interface MenuFilterProviderProps {
	/**
	 * Filter function used to match items against the query. Receives each item's `label` (or its
	 * rendered text) and the trimmed query, and keeps the item when it returns `true`.
	 * By default, items match when they contain the query, ignoring case, accents, and punctuation.
	 * Pass `null` when rendering filtered items yourself.
	 */
	filter?: ((text: string, query: string) => boolean) | null | undefined;
	/**
	 * Whether filtering highlights the first matching item automatically.
	 * - `true`: highlight it while the query is not empty.
	 * - `'always'`: highlight it even when the query is empty.
	 * @default false
	 */
	autoHighlight?: boolean | "always" | undefined;
	/**
	 * The locale the default `filter` uses for string comparison.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The uncontrolled filter query when the menu is initially rendered.
	 * To render a controlled query, use the `value` prop instead.
	 */
	defaultValue?: string | undefined;
	/**
	 * The filter query (`bind:value`).
	 * Once the popup finishes closing, `onValueChange` is called with an empty query.
	 */
	value?: string | undefined;
	/** Event handler called when the filter query changes. */
	onValueChange?:
		| ((value: string, eventDetails: MenuFilterProviderChangeEventDetails) => void)
		| undefined;
	/** The `Menu.Root` or `Menu.SubmenuRoot` to make filterable. */
	children?: Snippet | undefined;
}

/** The props of Menu.Input. */
export interface MenuInputProps extends SohedraComponentProps<
	HTMLInputAttributes,
	MenuInputState,
	HTMLInputElement
> {}

/** The props of Menu.List. */
export interface MenuListProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuListState,
	HTMLDivElement
> {}

/** The props of Menu.Clear. */
export interface MenuClearProps
	extends
		NativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, MenuClearState, HTMLButtonElement> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of Menu.Empty. */
export interface MenuEmptyProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MenuEmptyState,
	HTMLDivElement
> {}

/** The text filters `Menu.useFilter` returns, for a filterable menu's `filter`. */
export interface MenuFilter {
	/** Returns whether the item matches the query anywhere. */
	contains: (text: string, query: string) => boolean;
	/** Returns whether the item starts with the query. */
	startsWith: (text: string, query: string) => boolean;
	/** Returns whether the item ends with the query. */
	endsWith: (text: string, query: string) => boolean;
}

/** The options of `Menu.useFilter`: the collator's, and its locale. */
export interface MenuFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
}
