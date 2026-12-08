import type {
	FilterQueryChangeDetails,
	FilterQueryChangeReason,
} from "../../foundation/filter/index.js";
import type { FieldRootState } from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	Orientation,
	PlatformEvent,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { ItemGroup, LabeledItem, LabeledItems } from "../../foundation/list/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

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
export interface SelectItemMetadata<T extends PlatformTypes = PlatformTypes> {
	readonly value: unknown;
	/** The item's Select.ItemText element, which item-aligned positioning lines up. */
	readonly textElement: T["element"] | null;
}

export interface SelectTriggerState extends FieldRootState {
	/** Whether the select popup is currently open. */
	open: boolean;
	/** Whether the select popup is readonly. */
	readOnly: boolean;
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
