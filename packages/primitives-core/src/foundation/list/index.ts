// List: a list in a popup: its highlight under the keys and the pointer, what a press on its trigger asks for, and the rules of its selection and labels.
export { ListNavigation, type ListNavigationDeps } from "./list-navigation.svelte.js";
export {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	findSelectionIndex,
	hasNullItemLabel,
	isSelectedValueDirty,
	type ItemEqualityComparer,
	matchItemText,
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
