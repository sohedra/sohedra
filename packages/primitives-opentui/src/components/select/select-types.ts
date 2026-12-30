import type { TextFilter } from "@sohedra/primitives-core/foundation/filter";
import type { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { ListHighlightDetails } from "@sohedra/primitives-core/foundation/list";
import type { CollisionAvoidance } from "@sohedra/primitives-core/foundation/position";
import type {
	SelectArrowState,
	SelectBackdropState,
	SelectClearState,
	SelectEmptyState,
	SelectFilterProviderChangeEventReason,
	SelectFilterProviderState,
	SelectInputState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectIconState,
	SelectItemIndicatorState,
	SelectItemState,
	SelectItemTextState,
	SelectItems,
	SelectLabelState,
	SelectListState,
	SelectPopupState,
	SelectPortalState,
	SelectPositionerState,
	SelectRootChangeEventReason,
	SelectRootState,
	SelectTriggerState,
	SelectValueState,
	SelectFilterProviderChangeEventDetails as PlatformSelectFilterProviderChangeEventDetails,
	SelectRootChangeEventDetails as PlatformSelectRootChangeEventDetails,
	SelectRootOpenChangeEventDetails as PlatformSelectRootOpenChangeEventDetails,
} from "@sohedra/primitives-core/select";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { TextFilterOptions } from "../../foundation/filter/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	SelectArrowState,
	SelectBackdropState,
	SelectClearState,
	SelectEmptyState,
	SelectFilterProviderChangeEventReason,
	SelectFilterProviderState,
	SelectInputState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectIconState,
	SelectItemIndicatorState,
	SelectItemState,
	SelectItemTextState,
	SelectItems,
	SelectLabelState,
	SelectListState,
	SelectPopupState,
	SelectPortalState,
	SelectPositionerState,
	SelectRootChangeEventReason,
	SelectRootState,
	SelectTriggerState,
	SelectValueState,
};

/** The details of a highlight change: why it changed, its event, and the highlighted item's index. */
export type SelectRootHighlightEventDetails = ListHighlightDetails<OpenTUITypes>;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type SelectRootChangeEventDetails = PlatformSelectRootChangeEventDetails<OpenTUITypes>;

/** The details of an open change, with `preventUnmountOnClose()`. */
export type SelectRootOpenChangeEventDetails =
	PlatformSelectRootOpenChangeEventDetails<OpenTUITypes>;

/** Why the highlighted item changed: a key or typeahead, the pointer, or another reason. */
export type SelectRootHighlightEventReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

/** What the select's value is given as: a list in multiple mode. */
type SelectInputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? readonly Value[]
	: Value;

/** What `onValueChange` reports: a list in multiple mode, else the value or `null`. */
type SelectOutputValue<Value, Multiple extends boolean | undefined> = Multiple extends true
	? Value[]
	: Value | null;

/** The props of Select.Root. */
export interface SelectRootProps<Value = unknown, Multiple extends boolean | undefined = false> {
	/** The select's parts. */
	children?: Snippet | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/** The id of the Select. */
	id?: string | undefined;
	/** Whether the user must choose a value before submitting a form. @default false */
	required?: boolean | undefined;
	/** Whether the user should be unable to choose a different option from the popup. @default false */
	readOnly?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/** Whether multiple items can be selected. @default false */
	multiple?: Multiple | undefined;
	/**
	 * Whether moving the mouse over items highlights them.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item
	 * value (or `undefined` if no item is highlighted) and event details with a `reason` property
	 * describing why the highlight changed. The `reason` can be:
	 * - `'keyboard'`: the highlight changed due to keyboard navigation or typeahead.
	 * - `'pointer'`: the highlight changed due to the mouse.
	 * - `'none'`: the highlight changed for another reason, such as filtering, the item list
	 *   changing, or the popup opening or closing.
	 */
	onItemHighlighted?:
		| ((itemValue: Value | undefined, eventDetails: ListHighlightDetails<OpenTUITypes>) => void)
		| undefined;
	/**
	 * Whether the select popup is initially open. To render a controlled select popup, use the
	 * `open` prop instead.
	 * @default false
	 */
	defaultOpen?: boolean | undefined;
	/** Event handler called when the select popup is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: SelectRootOpenChangeEventDetails) => void)
		| undefined;
	/** Event handler called after any animations complete when the popup is opened or closed. */
	onOpenChangeComplete?: ((open: boolean) => void) | undefined;
	/** Whether the select popup is currently open (`bind:open`). */
	open?: boolean | undefined;
	/**
	 * Determines if the select enters a modal state when open.
	 * - `true`: what is below the popup takes no press.
	 * - `false`: the rest of the app can still be used.
	 * @default true
	 */
	modal?: boolean | undefined;
	/**
	 * Data structure of the items rendered in the select popup. When specified, `<Select.Value>`
	 * renders the label of the selected item instead of the raw value.
	 */
	items?: SelectItems | undefined;
	/**
	 * When the item values are objects, converts an object value to the label the trigger shows.
	 * A `{ value, label }` object uses its label without it.
	 */
	itemToStringLabel?: ((itemValue: Value) => string) | undefined;
	/**
	 * When the item values are objects, converts an object value to the string a form gets.
	 * A `{ value, label }` object uses its value without it.
	 */
	itemToStringValue?: ((itemValue: Value) => string) | undefined;
	/**
	 * Custom comparison logic used to determine if a select item value matches the current selected
	 * value. Useful when item values are objects without matching referentially. Defaults to
	 * `Object.is` comparison.
	 */
	isItemEqualToValue?: ((itemValue: Value, value: Value) => boolean) | undefined;
	/**
	 * The uncontrolled value of the select when it's initially rendered. To render a controlled
	 * select, use the `value` prop instead.
	 */
	defaultValue?: SelectInputValue<Value, Multiple> | null | undefined;
	/** The value of the select (`bind:value`). */
	value?: SelectInputValue<Value, Multiple> | null | undefined;
	/** Event handler called when the value of the select changes. */
	onValueChange?:
		| ((
				value: SelectOutputValue<Value, Multiple>,
				eventDetails: SelectRootChangeEventDetails,
		  ) => void)
		| undefined;
}

/** The imperative actions on `bind:this` of a Select.Root. */
export interface SelectRootActions {
	/**
	 * Ends the closing phase of the select after an externally controlled closing animation
	 * finishes. Call `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	unmount: () => void;
	/** Closes the select. */
	close: () => void;
}

/** Select.Root as a component type, generic over the value and `multiple`. */
export interface SelectRootComponent {
	new <Value = unknown, Multiple extends boolean | undefined = false>(
		options: ComponentConstructorOptions<SelectRootProps<Value, Multiple>>,
	): SvelteComponent<SelectRootProps<Value, Multiple>> & {
		$$bindings?: "open" | "value";
	} & SelectRootActions;
	<Value = unknown, Multiple extends boolean | undefined = false>(
		internals: unknown,
		props: SelectRootProps<Value, Multiple>,
	): ReturnType<Component<SelectRootProps<Value, Multiple>, SelectRootActions>>;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open" | "value";
}

/** The props of Select.Label. */
export interface SelectLabelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectLabelState
> {}

/** The props of Select.Trigger. The mouse opens the select at `onMouseDown`, before `onPress` tells of a whole click. */
export interface SelectTriggerProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	SelectTriggerState
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Select.Value. */
export interface SelectValueProps extends Omit<
	SohedraComponentProps<OpenTUIElements["text"], SelectValueState>,
	"children" | "placeholder"
> {
	/**
	 * Formats the selected value: a snippet given the value. Treat the value as read-only: in
	 * `multiple` mode it may be a shared frozen array when nothing is selected.
	 */
	children?: Snippet<[value: unknown]> | undefined;
	/**
	 * The placeholder to display when no value is selected. Overridden by `children`, or by a null
	 * item's label in `items`.
	 */
	placeholder?: string | Snippet | undefined;
}

/** The props of Select.Icon. */
export interface SelectIconProps extends SohedraComponentProps<
	OpenTUIElements["text"],
	SelectIconState
> {}

/** The props of Select.Portal. */
export interface SelectPortalProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectPortalState
> {}

/** The props of Select.Backdrop. */
export interface SelectBackdropProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectBackdropState
> {}

/** The props of Select.Positioner. */
export interface SelectPositionerProps extends AnchoredPositionerProps<SelectPositionerState> {
	/**
	 * Whether the popup stops following the anchor's layout shifts.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/** Determines how to handle collisions when positioning the popup. @default { fallbackAxisSide: 'none' } */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

/** The props of Select.Popup. */
export interface SelectPopupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectPopupState
> {
	/**
	 * Determines the element to focus when the select popup is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *	 Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *	 do nothing.
	 */
	finalFocus?: FocusTarget;
}

/** The props of Select.List. */
export interface SelectListProps extends SohedraComponentProps<
	Omit<OpenTUIElements["scrollbox"], "focusable">,
	SelectListState
> {}

export interface SelectItemProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	SelectItemState
> {
	/** A unique value that identifies this select item. @default null */
	value?: unknown;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/**
	 * The text that typing matches to jump to the item, and that a filter matches. What Select.ItemText shows when not given.
	 */
	label?: string | undefined;
}

/** The props of Select.ItemIndicator. */
export interface SelectItemIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectItemIndicatorState
> {
	/** Whether to keep the element mounted when the item is not selected. */
	keepMounted?: boolean | undefined;
}

/** The props of Select.ItemText. */
export interface SelectItemTextProps extends SohedraComponentProps<
	OpenTUIElements["text"],
	SelectItemTextState
> {}

/** The props of Select.Arrow. */
export interface SelectArrowProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectArrowState
> {}

/** The props of Select.Group. */
export interface SelectGroupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectGroupState
> {}

/** The props of Select.GroupLabel. */
export interface SelectGroupLabelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectGroupLabelState
> {}

/**
 * The details of a filter query change, with `cancel()` to refuse it. `isItemPress`: when `reason`
 * is `input-clear` in multiple mode, whether an item press caused the clear.
 */
export type SelectFilterProviderChangeEventDetails =
	PlatformSelectFilterProviderChangeEventDetails<OpenTUITypes>;

/** The props of Select.FilterProvider. */
export interface SelectFilterProviderProps {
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
	 * Opening the select from the keyboard highlights the selected item either way, or, when none
	 * is selected, the first item (the last with ArrowUp). With either value, the arrow keys wrap
	 * within the list rather than returning to the input, and with `'always'` a pointer highlight
	 * stays when the pointer leaves.
	 * @default false
	 */
	autoHighlight?: boolean | "always" | undefined;
	/** The locale the default `filter` uses for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The uncontrolled filter query when the select is initially rendered. To render a controlled
	 * query, use the `value` prop instead.
	 */
	defaultValue?: string | undefined;
	/**
	 * The filter query, not the selected value (`value` on `<Select.Root>`). Use when controlled.
	 * Once the popup finishes closing, `onValueChange` is called with an empty query; to keep the
	 * query, call `eventDetails.cancel()` when the reason is `popup-close`.
	 */
	value?: string | undefined;
	/** Event handler called when the filter query changes. */
	onValueChange?:
		| ((value: string, eventDetails: SelectFilterProviderChangeEventDetails) => void)
		| undefined;
	/** The `<Select.Root>` to make filterable. */
	children?: Snippet | undefined;
}

/** The props of Select.Input. */
export interface SelectInputProps extends Omit<
	SohedraComponentProps<OpenTUIElements["input"], SelectInputState>,
	"value" | "focusable"
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Select.Clear. */
export interface SelectClearProps extends SohedraComponentProps<
	PressableAttributes<OpenTUIElements["box"]>,
	SelectClearState
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Select.Empty. */
export interface SelectEmptyProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	SelectEmptyState
> {}

/**
 * The text filters `Select.useFilter` returns, for a filterable select's `filter`: whether an item
 * holds the query anywhere (`contains`), at its start (`startsWith`) or at its end (`endsWith`).
 */
export type SelectFilter = TextFilter;

/** The options of `Select.useFilter`: the collator's, and its locale. */
export type SelectFilterOptions = TextFilterOptions;
