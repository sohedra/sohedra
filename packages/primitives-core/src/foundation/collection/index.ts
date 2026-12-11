// Collection: a component's items in document order, what the platform knows of each, the steps over them, and typing to jump to one.
export { CollectionItem } from "./collection-item.svelte.js";
export {
	findNonDisabledIndex,
	getMaxIndex,
	getMinIndex,
	getNextIndex,
	isCharacterKey,
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
	isIndexDisabled,
	isIndexOutOfBounds,
	isMainAxisKey,
	isMainAxisToEndKey,
	isToEndKey,
	isVerticalKey,
	stepIndex,
} from "./collection-rules.js";
export { OrderedItems } from "./collection-ordered-items.svelte.js";
export { Typeahead } from "./collection-typeahead.js";
export type {
	CollectionEntry,
	CollectionRegistration,
	ItemFacts,
	NavigableList,
	CollectionItemDeps,
	CollectionItemProps,
	DisabledIndices,
	ListOrientation,
	ListStepOptions,
	OrderedItemsDeps,
	TypeaheadDeps,
	TypeaheadList,
	TypeaheadProps,
	TypeaheadResult,
} from "./collection-types.js";
export type { OrderObserver } from "../kernel/index.js";
