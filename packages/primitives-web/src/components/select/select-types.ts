import type { TextFilter } from "@sohedra/primitives-core/foundation/filter";
import type { Orientation, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type {
	SelectArrowState,
	SelectBackdropState,
	SelectClearState,
	SelectEmptyState,
	SelectFilterProviderChangeEventDetails as PlatformSelectFilterProviderChangeEventDetails,
	SelectFilterProviderChangeEventReason,
	SelectFilterProviderState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectIconState,
	SelectInputState,
	SelectItemGroup,
	SelectItemIndicatorState,
	SelectItems,
	SelectItemState,
	SelectItemTextState,
	SelectLabeledItem,
	SelectLabelState,
	SelectListState,
	SelectPopupState,
	SelectPortalState,
	SelectPositionerState,
	SelectRootChangeEventDetails as PlatformSelectRootChangeEventDetails,
	SelectRootChangeEventReason,
	SelectRootOpenChangeEventDetails as PlatformSelectRootOpenChangeEventDetails,
	SelectRootState,
	SelectScrollArrowState,
	SelectScrollDownArrowState,
	SelectScrollUpArrowState,
	SelectSeparatorState,
	SelectTriggerState,
	SelectValueState,
	SelectStore,
	SelectFilterMode,
} from "@sohedra/primitives-core/select";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements";

import type { TextFilterOptions } from "../../foundation/filter/index.js";
import type { FocusTarget } from "../../foundation/focus/index.js";
import type {
	ConstructorOptions,
	NonNativeButtonProps,
	SohedraComponentProps,
	SohedraGenericEventDetails,
	WebTypes,
} from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type {
	Align,
	AnchoredPositionerProps,
	Boundary,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	Side,
} from "../../foundation/position/index.js";

export type {
	Align,
	Boundary,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	SelectArrowState,
	SelectBackdropState,
	SelectClearState,
	SelectEmptyState,
	SelectFilterProviderChangeEventReason,
	SelectFilterProviderState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectIconState,
	SelectInputState,
	SelectItemGroup,
	SelectItemIndicatorState,
	SelectItems,
	SelectItemState,
	SelectItemTextState,
	SelectLabeledItem,
	SelectLabelState,
	SelectListState,
	SelectPopupState,
	SelectPortalState,
	SelectPositionerState,
	SelectRootChangeEventReason,
	SelectRootState,
	SelectScrollArrowState,
	SelectScrollDownArrowState,
	SelectScrollUpArrowState,
	SelectSeparatorState,
	SelectTriggerState,
	SelectValueState,
	Side,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type SelectRootChangeEventDetails = PlatformSelectRootChangeEventDetails<WebTypes>;
/** The details of an open change, with `preventUnmountOnClose()`. */
export type SelectRootOpenChangeEventDetails = PlatformSelectRootOpenChangeEventDetails<WebTypes>;

/** Why the highlighted item changed: a key or typeahead, the pointer, or another reason. */
export type SelectRootHighlightEventReason =
	| typeof REASONS.keyboard
	| typeof REASONS.pointer
	| typeof REASONS.none;

interface SelectRootHighlightIndex {
	/** The index of the highlighted item among the rendered items, or `-1` when none is highlighted. */
	index: number;
}

/**
 * The details of a highlight change: why it changed, its event, and the highlighted item's index.
 * A pointer's event may be a `MouseEvent` rather than a `PointerEvent`.
 */
export type SelectRootHighlightEventDetails =
	| ({
			reason: typeof REASONS.pointer;
			event: MouseEvent | PointerEvent;
	  } & SelectRootHighlightIndex)
	| SohedraGenericEventDetails<
			typeof REASONS.keyboard | typeof REASONS.none,
			SelectRootHighlightIndex
	  >;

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
	/** The hidden input element (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/** Identifies the form that owns the hidden input. Useful when the select is outside the form. */
	form?: string | undefined;
	/** Provides a hint to the browser for autofill. */
	autoComplete?: HTMLInputAttributes["autocomplete"] | undefined;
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
	 * Whether moving the pointer over items should highlight them. Disabling this prop allows CSS
	 * `:hover` to be differentiated from the `:focus` (`data-highlighted`) state.
	 * @default true
	 */
	highlightItemOnHover?: boolean | undefined;
	/**
	 * Callback fired when an item is highlighted or unhighlighted. Receives the highlighted item
	 * value (or `undefined` if no item is highlighted) and event details with a `reason` property
	 * describing why the highlight changed. The `reason` can be:
	 * - `'keyboard'`: the highlight changed due to keyboard navigation or typeahead.
	 * - `'pointer'`: the highlight changed due to pointer hovering. The event may be a `MouseEvent`
	 *   rather than a `PointerEvent`.
	 * - `'none'`: the highlight changed for another reason, such as filtering, the item list
	 *   changing, or the popup opening or closing.
	 */
	onItemHighlighted?:
		| ((itemValue: Value | undefined, eventDetails: SelectRootHighlightEventDetails) => void)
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
	 * - `true`: user interaction is limited to the select: document page scroll is locked and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 *
	 * On touch devices, a `true` modal blocks outside taps but leaves the page scrollable unless
	 * the popup spans nearly the full viewport width, matching native iOS behavior.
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
	 * When the item values are objects, converts an object value to the string a form submits.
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
		options: ConstructorOptions<SelectRootProps<Value, Multiple>>,
	): SvelteComponent<SelectRootProps<Value, Multiple>> & {
		$$bindings?: "open" | "value" | "inputRef";
	} & SelectRootActions;
	<Value = unknown, Multiple extends boolean | undefined = false>(
		this: void,
		internals: ComponentInternals,
		props: SelectRootProps<Value, Multiple>,
	): ReturnType<Component<SelectRootProps<Value, Multiple>, SelectRootActions>>;
	/** The custom element class, as Svelte's `Component` type declares it. */
	element?: typeof HTMLElement;
	/** The bindable props, as Svelte's `Component` type declares them. */
	z_$$bindings?: "open" | "value" | "inputRef";
}

/** The props of Select.Label. */
export interface SelectLabelProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLDivElement>, SelectLabelState, HTMLDivElement>,
	"id"
> {}

export interface SelectTriggerProps
	extends
		NonNativeButtonProps,
		SohedraComponentProps<HTMLButtonAttributes, SelectTriggerState, HTMLButtonElement> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Select.Value. */
export interface SelectValueProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLSpanElement>, SelectValueState, HTMLSpanElement>,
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
	HTMLAttributes<HTMLSpanElement>,
	SelectIconState,
	HTMLSpanElement
> {}

/** The props of Select.Portal. */
export interface SelectPortalProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectPortalState,
	HTMLDivElement
> {
	/** A parent element to render the portal element into. */
	container?: PortalContainer;
}

/** The props of Select.Backdrop. */
export interface SelectBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectBackdropState,
	HTMLDivElement
> {}

/** The props of Select.Positioner. */
export interface SelectPositionerProps extends AnchoredPositionerProps<SelectPositionerState> {
	/**
	 * Whether to disable the popup from tracking any layout shift of its positioning anchor.
	 * @default false (true while the selected item is aligned with the trigger)
	 */
	disableAnchorTracking?: boolean | undefined;
	/** Determines how to handle collisions when positioning the popup. @default { fallbackAxisSide: 'none' } */
	collisionAvoidance?: CollisionAvoidance | undefined;
	/**
	 * Whether the positioner overlaps the trigger so the selected item's text is aligned with the
	 * trigger's value text. This only applies to mouse input and is automatically disabled if there
	 * is not enough space.
	 * Ignored in a filterable select.
	 * @default true
	 */
	alignItemWithTrigger?: boolean | undefined;
}

/** The props of Select.Popup. */
export interface SelectPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectPopupState,
	HTMLDivElement
> {
	/**
	 * Determines the element to focus when the select popup is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *	 Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *	 do nothing.
	 */
	finalFocus?: FocusTarget;
}

/** The props of Select.List. */
export interface SelectListProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectListState,
	HTMLDivElement
> {}

export interface SelectItemProps
	extends
		NonNativeButtonProps,
		Omit<SohedraComponentProps<HTMLAttributes<HTMLDivElement>, SelectItemState>, "id"> {
	/** A unique value that identifies this select item. @default null */
	value?: unknown;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
	/**
	 * Overrides the text used for keyboard text navigation and filtering inside
	 * `Select.FilterProvider`.
	 *
	 * Defaults to the item text content if not provided.
	 */
	label?: string | undefined;
}

/** The props of Select.ItemIndicator. */
export interface SelectItemIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	SelectItemIndicatorState,
	HTMLSpanElement
> {
	/** Whether to keep the HTML element in the DOM when the item is not selected. */
	keepMounted?: boolean | undefined;
}

/** The props of Select.ItemText. */
export interface SelectItemTextProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectItemTextState,
	HTMLDivElement
> {}

/** The props of Select.Arrow. */
export interface SelectArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectArrowState,
	HTMLDivElement
> {}

/** The props of the scroll arrows' shared part. */
export interface SelectScrollArrowProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectScrollArrowState,
	HTMLDivElement
> {
	/** Which way the arrow scrolls. */
	direction: "up" | "down";
	/** Whether to keep the HTML element in the DOM while the popup is not scrollable. @default false */
	keepMounted?: boolean | undefined;
}

/** The props of Select.ScrollUpArrow. */
export interface SelectScrollUpArrowProps extends Omit<SelectScrollArrowProps, "direction"> {}

/** The props of Select.ScrollDownArrow. */
export interface SelectScrollDownArrowProps extends Omit<SelectScrollArrowProps, "direction"> {}

/** The props of Select.Group. */
export interface SelectGroupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectGroupState,
	HTMLDivElement
> {}

/** The props of Select.GroupLabel. */
export interface SelectGroupLabelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectGroupLabelState,
	HTMLDivElement
> {}

/** The props of Select.Separator. */
export interface SelectSeparatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectSeparatorState,
	HTMLDivElement
> {
	/** The orientation of the separator. @default 'horizontal' */
	orientation?: Orientation | undefined;
}

/**
 * The details of a filter query change, with `cancel()` to refuse it. `isItemPress`: when `reason`
 * is `input-clear` in multiple mode, whether an item press caused the clear.
 */
export type SelectFilterProviderChangeEventDetails =
	PlatformSelectFilterProviderChangeEventDetails<WebTypes>;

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

/** The props of Select.Input. It always renders its own `name` and `form`. */
export interface SelectInputProps extends Omit<
	SohedraComponentProps<HTMLInputAttributes, SelectInputState, HTMLInputElement>,
	"name" | "form"
> {}

/** The props of Select.Clear. */
export interface SelectClearProps extends SohedraComponentProps<
	HTMLButtonAttributes,
	SelectClearState,
	HTMLButtonElement
> {
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the `render`
	 * snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean | undefined;
}

/** The props of Select.Empty. */
export interface SelectEmptyProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SelectEmptyState,
	HTMLDivElement
> {}

/**
 * The text filters `Select.useFilter` returns, for a filterable select's `filter`: whether an item
 * holds the query anywhere (`contains`), at its start (`startsWith`) or at its end (`endsWith`).
 */
export type SelectFilter = TextFilter;

/** The options of `Select.useFilter`: the collator's, and its locale. */
export type SelectFilterOptions = TextFilterOptions;

/** What Select.Popup gives Select.List: the scroll handling of item-aligned placement. */
export interface SelectPopupView {
	/** The list scrolled. */
	handleScroll(scroller: HTMLElement): void;
}

export type Select = SelectStore<WebTypes>;

export type Filter = SelectFilterMode<WebTypes>;

/** What Select.Popup tells `useSelectPopupAlignment`, from its options function. */
export interface SelectPopupAlignmentOptions {
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}

/** What `useSelectPopupAlignment` returns. */
export interface SelectPopupAlignment {
	/** The list, or the popup without one, scrolled: an aligned popup grows toward its free edge. */
	handleScroll(scroller: HTMLElement): void;
}

export type Scale = { x: number; y: number };
