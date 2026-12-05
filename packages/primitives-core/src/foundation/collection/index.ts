// Collection: a component's items in document order, what the platform knows of each, the steps over them, and typing to jump to one.
export {
	CollectionItem,
	type CollectionItemDeps,
	type CollectionItemProps,
} from "./collection-item.svelte.js";
export {
	type DisabledIndices,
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
	type ListOrientation,
	type ListStepOptions,
	stepIndex,
} from "./collection-rules.js";
export { CollectionStore, type CollectionStoreDeps } from "./collection-store.svelte.js";
export {
	Typeahead,
	type TypeaheadDeps,
	type TypeaheadList,
	type TypeaheadProps,
	type TypeaheadResult,
} from "./collection-typeahead.js";
export type {
	CollectionEntry,
	CollectionRegistration,
	ItemInfo,
	NavigableList,
} from "./collection-types.js";
export type { OrderObserver } from "../kernel/index.js";
