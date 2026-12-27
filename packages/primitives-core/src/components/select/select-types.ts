import type {
	FilterQueryChangeDetails,
	FilterQueryChangeReason,
	FilterQueryProps,
	FilterMatch,
	FilterQueryPopupView,
} from "../../foundation/filter/index.js";
import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	Orientation,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Bound,
	Scheduler,
	Rect,
	Platform,
} from "../../foundation/kernel/index.js";
import type {
	ItemGroup,
	LabeledItem,
	LabeledItems,
	ItemEqualityComparer,
	ListValueProps,
	ListHighlightDetails,
	ListFocus,
} from "../../foundation/list/index.js";
import type { PopupStoreProps, PopupStoreDeps } from "../../foundation/popup/index.js";
import type { Align, Side, PositionerStore } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { SelectStore } from "./select-store.svelte.js";

/** The state of Select.Root, which its parts' `render` snippets receive through them. */
export interface SelectRootState {}

/** Why the select opened or closed, or its value changed. */
export type SelectRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.windowResize
	| typeof REASONS.itemPress
	| typeof REASONS.focusOut
	| typeof REASONS.listNavigation
	| typeof REASONS.cancelOpen
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type SelectRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	SelectRootChangeEventReason | T["reasons"],
	{},
	T
>;

/**
 * The event of an item press: in a multiple filterable select it also clears the query, so it is
 * the platform's event for both.
 */
export type SelectItemPressEvent<T extends PlatformTypes> = PlatformEvent<
	T,
	typeof REASONS.itemPress
> &
	PlatformEvent<T, typeof REASONS.inputClear>;

/** The details of an open change, with `preventUnmountOnClose()`. */
export type SelectRootOpenChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	SelectRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** An item of `items` given as an array: its value and the label the trigger shows for it. */
export type SelectLabeledItem = LabeledItem;

/** A group of `items`: any fields, with the group's own `items`. */
export type SelectItemGroup<Item = unknown> = ItemGroup<Item>;

/** The `items` prop: labels by value, labelled items, or groups of labelled items. */
export type SelectItems = LabeledItems;

/** What an item registers with the select's collection: its value and its text element. */
export interface SelectItemFacts<T extends PlatformTypes = PlatformTypes> {
	readonly value: unknown;
	/** The item's Select.ItemText element, which item-aligned positioning lines up. */
	readonly textElement: T["element"] | null;
}

export interface SelectTriggerState extends FieldRootState {
	/** Whether the select popup is currently open. */
	open: boolean;
	/** Whether the select popup is readonly. */
	readOnly: boolean;
	/** Whether a value must be chosen before a form submits. */
	required: boolean;
	/** Indicates which side the corresponding popup is positioned relative to its anchor. */
	popupSide: Side | null;
	/** The value of the currently selected item. */
	value: unknown;
	/** Whether the select doesn't have a value. */
	placeholder: boolean;
}

export interface SelectValueState {
	/** The value of the currently selected item. */
	value: unknown;
	/** Whether the placeholder is being displayed. */
	placeholder: boolean;
}

export interface SelectIconState {
	/** Whether the select popup is currently open. */
	open: boolean;
}

export type SelectLabelState = FieldRootState;

export interface SelectPortalState {}

export interface SelectBackdropState {
	/** Whether the component is open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

export interface SelectPositionerState {
	/** Whether the component is open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side | "none";
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: "click" | "dismiss" | undefined;
}

export interface SelectPopupState {
	/** The side of the anchor the component is placed on. */
	side: Side | "none";
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the component is open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether transitions should be skipped. */
	instant: "click" | "dismiss" | undefined;
}

export interface SelectListState {}

export interface SelectItemState {
	/** Whether the item should ignore user interaction. */
	disabled: boolean;
	/** Whether the item is selected. */
	selected: boolean;
	/** Whether the item is highlighted. */
	highlighted: boolean;
}

export interface SelectItemIndicatorState {
	/** Whether the item is selected. */
	selected: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

export interface SelectItemTextState {}

export interface SelectArrowState {
	/** Whether the select popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side | "none";
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

export interface SelectScrollArrowState {
	/** The direction of the element. */
	direction: "up" | "down";
	/** Whether the element is visible. */
	visible: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side | "none";
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Select.ScrollUpArrow: empty, its element renders the scroll arrow's state. */
export interface SelectScrollUpArrowState {}

/** The state of Select.ScrollDownArrow: empty, its element renders the scroll arrow's state. */
export interface SelectScrollDownArrowState {}

export interface SelectGroupState {}

export interface SelectGroupLabelState {}

export interface SelectSeparatorState {
	/** The orientation of the separator. */
	orientation: Orientation;
}

/** The state of Select.FilterProvider, which renders no element. */
export interface SelectFilterProviderState {}

/** Why the filter query changed. */
export type SelectFilterProviderChangeEventReason = FilterQueryChangeReason;

/** The details of a filter query change, with `cancel()` to refuse it. */
export type SelectFilterProviderChangeEventDetails<T extends PlatformTypes> =
	FilterQueryChangeDetails<T>;

export interface SelectInputState {
	/** Whether the input shows its focus ring. Cleared when keyboard navigation highlights an item. */
	highlighted: boolean;
}

export interface SelectClearState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

export interface SelectEmptyState {}

/** The Select.FilterProvider props the filter reads. Its `value` binding comes beside them. */
export interface SelectFilterProps<T extends PlatformTypes> extends FilterQueryProps<T> {
	/** The match: `undefined` for the locale's, `null` when the app filters the items itself. */
	readonly filter: FilterMatch | null | undefined;
	/** Whether filtering highlights the first match: with a query, or `always`. */
	readonly autoHighlight: boolean | "always" | undefined;
	/** The locale the default match compares in. */
	readonly locale: unknown;
}

/** What Select.FilterProvider hands the select it wraps. */
export interface SelectFilterProviderView<T extends PlatformTypes> {
	/** The provider's props. */
	readonly props: () => SelectFilterProps<T>;
	/** The `value` binding: the query. */
	readonly value: Bound<string | undefined>;
}

/** The select a filter belongs to, as the filter reads it. Its names are the select store's own. */
export interface SelectFilterModeSelectView {
	readonly popup: FilterQueryPopupView;
	/** Whether the select ignores user interaction. */
	readonly disabled: boolean;
	/** The highlighted index. */
	readonly activeIndex: number | null;
	/** Highlights the item at `index`, or none. */
	setActiveIndex(index: number | null): void;
	readonly collection: { readonly elements: readonly unknown[] };
	readonly selection: {
		readonly values: readonly unknown[];
		readonly isItemEqualToValue: ItemEqualityComparer;
	};
}

/** What a select's filter is given once, by the select. */
export interface SelectFilterModeDeps<T extends PlatformTypes> {
	/** The select the filter belongs to. */
	readonly select: SelectFilterModeSelectView;
	/** The services the filter uses: the collator for its matching, and timers. */
	readonly platform: Pick<Platform<T>, "locale" | "scheduler" | "events">;
}

/** What the mouse-up gate reads of its select. */
export interface SelectMouseUpProps {
	/** Whether the popup is open. */
	readonly open: boolean;
}

/** What the mouse-up gate is given once. */
export interface SelectMouseUpDeps {
	/** The platform's scheduler, which times the delay after opening. */
	readonly scheduler: Scheduler;
}

/** An item's vertical extent inside its scroller (its `offsetTop` and `offsetHeight`). */
export interface ItemExtent {
	readonly top: number;
	readonly height: number;
}

/**
 * What item-aligned positioning measures before placing the popup, in CSS pixels. A computed
 * style that doesn't parse is `NaN`: the margins and the minimum height then take their defaults
 * (`DEFAULT_MARGIN` and `DEFAULT_MIN_HEIGHT`, as a literal `0` does).
 */
export interface ItemAlignmentMeasures {
	readonly rtl: boolean;
	readonly trigger: Rect;
	readonly positioner: Rect;
	/** Select.Value's box, when rendered. */
	readonly value: Rect | null;
	/** The selected item's text (or the first item's, with nothing selected), when rendered. */
	readonly text: Rect | null;
	/** The document's client size. */
	readonly viewportWidth: number;
	readonly viewportHeight: number;
	readonly marginTop: number;
	readonly marginBottom: number;
	readonly minHeight: number;
	readonly popupBorderBottom: number;
	/** The popup's `max-height` in pixels, `Infinity` when it isn't a pixel value. */
	readonly maxPopupHeight: number;
	/** The scroller's content height. */
	readonly scrollHeight: number;
}

/** The first placement: written before the scroller is measured again. */
export interface ItemAlignmentPlan {
	readonly left: number;
	readonly height: number;
	readonly marginTop: number;
	readonly marginBottom: number;
	/** The scroll that lines the selected item's text up with the trigger's value. */
	readonly scrollTop: number;
	readonly idealHeight: number;
	/** The viewport height inside the margins. */
	readonly viewportHeight: number;
	readonly maxHeight: number;
	readonly minHeight: number;
}

/** The second half of the placement, or a fallback to normal positioning. */
export type ItemAlignmentSettlement =
	| { readonly fallback: true }
	| {
			readonly fallback: false;
			/** Pinned to the top (`top` set) or to the bottom (`bottom: 0`) of the viewport. */
			readonly edge: "top" | "bottom";
			/** The `top` offset when pinned to the top. */
			readonly top: number;
			readonly height: number;
			/** The scroll to apply: the measured maximum (`'max'`) or an offset. */
			readonly scrollTop: number | "max";
			/** The transform origin's vertical percentage, at the text's center. */
			readonly originY: number | null;
			/** Whether the popup can't grow any more as the list scrolls. */
			readonly reachedMaxHeight: boolean;
	  };

/** What the scroll handler of an item-aligned popup pinned to an edge measures. */
export interface ScrollGrowthMeasures {
	readonly edge: "top" | "bottom";
	readonly currentHeight: number;
	/** The viewport height inside the margins, capped by the popup's `max-height`. */
	readonly maxAvailableHeight: number;
	readonly scrollTop: number;
	readonly maxScrollTop: number;
}

/** How an item-aligned popup grows as its list scrolls toward the edge it isn't pinned to. */
export interface ScrollGrowth {
	/** The positioner's new height, or `null` to keep it. */
	readonly height: number | null;
	/**
	 * The scroll to apply after resizing: `'max'` for the re-measured maximum, an offset (clamped
	 * to the re-measured range), or `null` for none.
	 */
	readonly scrollTop: number | "max" | null;
	/** Whether a small scroll difference is snapped exactly (at the edge). */
	readonly snap: boolean;
	readonly reachedMaxHeight: boolean;
}

/** What a select's list navigation follows. */
export interface SelectNavigationInput {
	readonly disabled: boolean;
	readonly highlightItemOnHover: boolean;
	readonly selectedIndex: number | null;
	/** A filterable select's filter; `null` for a plain select. */
	readonly filter: {
		/** Whether the list starts at the selected item: no query typed in this opening. */
		readonly navigateFromSelected: boolean;
		readonly keyboardOpen: boolean;
		readonly autoHighlight: boolean | "always";
	} | null;
}

/** What the selected index reads of the select's value. The names are `ListValue`'s own. */
export interface SelectSelectedIndexValue {
	/** The registered items' values by index. */
	readonly values: readonly unknown[];
	/** The select's value. */
	readonly current: unknown;
	readonly isItemEqualToValue: ItemEqualityComparer;
	readonly multiple: boolean;
}

/** What the selected index is given once, by its select. */
export interface SelectSelectedIndexDeps {
	/** The select's popup: whether it is open, and whether it is still opening or closing. */
	readonly popup: { readonly open: boolean; readonly transitionStatus: TransitionStatus };
	/** The select's value. */
	readonly value: SelectSelectedIndexValue;
}

export interface SelectionPhase {
	readonly index: number | null;
	readonly values: readonly unknown[];
	/** The value the index locates. */
	readonly anchor: unknown;
	readonly comparer: ItemEqualityComparer;
	readonly multiple: boolean;
}

export type Details<T extends PlatformTypes> = SelectRootOpenChangeEventDetails<T>;

/** The Select.Root props the store reads. The `open` and `value` bindings are deps. */
export interface SelectStoreProps<T extends PlatformTypes>
	extends PopupStoreProps<Details<T>>, ListValueProps<SelectRootChangeEventDetails<T>> {
	/** The items the Value part reads labels from. */
	readonly items: SelectItems | undefined;
	/** The `id` prop: the select's id, unless its Field gives one. */
	readonly id: string | undefined;
	/** Whether the select ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user may not choose another item. */
	readonly readOnly: boolean | undefined;
	/** Whether a value must be chosen before a form submits. */
	readonly required: boolean | undefined;
	/** Whether the open select locks the page scroll and blocks outside presses. */
	readonly modal: boolean | undefined;
	/** Whether moving the pointer over items highlights them. */
	readonly highlightItemOnHover: boolean | undefined;
	/** Called with the highlighted item's value (`undefined` for none) each time it changes. */
	readonly onItemHighlighted:
		| ((itemValue: unknown, details: ListHighlightDetails<T>) => void)
		| undefined;
}

/** What a select is given once, from around its Root. */
export interface SelectStoreDeps<T extends PlatformTypes> extends PopupStoreDeps<T> {
	/** The platform: the popup's services, and order, focus and locale for the list. */
	readonly platform: Pick<
		Platform<T>,
		"scheduler" | "events" | "tree" | "order" | "focus" | "locale"
	>;
	/** The `value` binding. */
	readonly value: Bound<unknown>;
	/** The field the select is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the select: disabling it disables the select. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the select is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The select's id when neither the `id` prop nor a Field gives one. */
	readonly defaultId: string;
	/** How the platform moves focus to an item of the list and brings it into view. */
	readonly listFocus: ListFocus<T>;
	/** The Select.FilterProvider around the Root, which makes the select filterable; `null` for none. */
	readonly filter: SelectFilterProviderView<T> | null;
}

/** The Select.Item props the store reads. */
export interface SelectItemStoreProps {
	/** The item's value. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean;
}

/** What an item is given once, when it is built. */
export interface SelectItemStoreDeps<T extends PlatformTypes> {
	/** The select the item belongs to. */
	readonly select: SelectStore<T>;
}

/** What the platform saw of a click on an item. */
export interface SelectItemClick {
	/** Whether the click came from the keyboard or a screen reader. */
	readonly virtual: boolean;
	/** Whether the click names a pointer type. */
	readonly pointer: boolean;
	/** Whether no pointer gesture made the click (a key, assistive technology or a script). */
	readonly keyboardClick: boolean;
}

/** What a scroll arrow is given once. */
export interface SelectScrollArrowStoreDeps<T extends PlatformTypes> {
	/** The select the arrow scrolls. */
	readonly select: SelectStore<T>;
	/** The Positioner the arrow sits in. */
	readonly positioner: PositionerStore<T>;
	/** Which way the arrow scrolls. */
	readonly direction: "up" | "down";
	/** The platform's scheduler, which times the arrow's exit. */
	readonly scheduler: Scheduler;
}

/** The Select.Trigger props the store reads. */
export interface SelectTriggerStoreProps {
	/** The `id` prop: the trigger's id, else the select's. */
	readonly id: string | null | undefined;
	/** The `disabled` prop. */
	readonly disabled: boolean;
}

/** What a trigger is given once, when it is built. */
export interface SelectTriggerStoreDeps<T extends PlatformTypes> {
	/** The select the trigger opens. */
	readonly select: SelectStore<T>;
	/** The trigger's generated id, which its labelable names when the `id` prop is unset. */
	readonly defaultId: string;
}

/** What the platform saw of the release of a press that opened the select. */
export interface SelectPressReleaseFacts {
	/** Whether the release landed outside the trigger, its bounds and the popup. */
	readonly outside: boolean;
}
