// List: a list in a popup: its highlight under the keys and the pointer and its report to the app, what a press on its trigger asks for, and the rules of its selection and labels.
export {
	type ListHighlightDetails,
	type ListHighlightReason,
	ListHighlightReport,
	type ListHighlightReportDeps,
	type ListHighlightReportProps,
} from "./list-highlight-report.js";
export { ListNavigation, type ListNavigationDeps } from "./list-navigation.svelte.js";
export {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	findSelectionIndex,
	hasNullItemLabel,
	type HiddenInputFacts,
	isHiddenInputNeeded,
	isSelectedValueDirty,
	type ItemEqualityComparer,
	matchItemText,
	type OpenSelectionFacts,
	openSelectionAnchor,
	removeItem,
	resolveMultipleLabels,
	resolveSelectedLabel,
	stringifyAsLabel,
	stringifyAsValue,
} from "./list-selection-rules.js";
export type { ItemGroup, LabeledItem, LabeledItems } from "./list-selection-types.js";
export { listPressOpen, type ListTriggerPress } from "./list-trigger-rules.js";
export type {
	HighlightInput,
	ListFocus,
	ListFocusTarget,
	ListItemLeaveSource,
	ListItems,
	ListKeyResult,
	ListNavigationProps,
	ListOpenChangeDetails,
	ListPopupKeySource,
	ListPopupView,
} from "./list-types.js";
