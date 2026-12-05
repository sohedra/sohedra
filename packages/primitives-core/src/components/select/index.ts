// Select's stores, rules and types, as the platforms import them.
export {
	type SelectItemClick,
	SelectItemStore,
	type SelectItemStoreDeps,
	type SelectItemStoreProps,
} from "./select-item-store.svelte.js";
export {
	SELECTED_DELAY,
	SelectMouseUpStore,
	type SelectMouseUpStoreDeps,
	type SelectMouseUpStoreProps,
} from "./select-mouse-up-store.svelte.js";
export {
	getMaxScrollOffset,
	getScrollArrowTarget,
	type ItemAlignmentMeasures,
	type ItemAlignmentPlan,
	type ItemAlignmentSettlement,
	type ItemExtent,
	itemIndicatorState,
	normalizeScrollOffset,
	planItemAlignment,
	planScrollGrowth,
	resolveValueDisplay,
	SCROLL_EDGE_TOLERANCE_PX,
	type ScrollGrowth,
	type ScrollGrowthMeasures,
	scrollArrowVisibility,
	selectPressOpen,
	type SelectValueDisplay,
	settleItemAlignment,
} from "./select-rules.js";
export {
	SelectScrollArrowStore,
	type SelectScrollArrowStoreDeps,
} from "./select-scroll-arrow-store.svelte.js";
export {
	SelectStore,
	type SelectStoreDeps,
	type SelectStoreProps,
	type SelectTriggerPress,
} from "./select-store.svelte.js";
export {
	type SelectPressReleaseSource,
	SelectTriggerStore,
	type SelectTriggerStoreDeps,
	type SelectTriggerStoreProps,
} from "./select-trigger-store.svelte.js";
export type {
	SelectArrowState,
	SelectBackdropState,
	SelectGroupLabelState,
	SelectGroupState,
	SelectIconState,
	SelectItemGroup,
	SelectItemIndicatorState,
	SelectItemMetadata,
	SelectItems,
	SelectItemState,
	SelectItemTextState,
	SelectLabeledItem,
	SelectLabelState,
	SelectListState,
	SelectPopupState,
	SelectPortalState,
	SelectPositionerState,
	SelectRootChangeEventDetails,
	SelectRootChangeEventReason,
	SelectRootOpenChangeEventDetails,
	SelectRootState,
	SelectScrollArrowState,
	SelectScrollDownArrowState,
	SelectScrollUpArrowState,
	SelectSeparatorState,
	SelectTriggerState,
	SelectValueState,
} from "./select-types.js";
export {
	SelectValueStore,
	type SelectValueStoreDeps,
	type SelectValueStoreProps,
	type SelectValueView,
} from "./select-value-store.svelte.js";
