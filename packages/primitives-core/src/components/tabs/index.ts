// Tabs' stores, rules and types, as the platforms import them.
export {
	type TabsHighlightSource,
	TabsListStore,
	type TabsListStoreDeps,
	type TabsListStoreProps,
} from "./tabs-list-store.svelte.js";
export {
	type TabsIndicatorMeasurement,
	TabsIndicatorStore,
	type TabsIndicatorStoreDeps,
} from "./tabs-indicator-store.svelte.js";
export {
	TabsPanelStore,
	type TabsPanelStoreDeps,
	type TabsPanelStoreProps,
} from "./tabs-panel-store.svelte.js";
export type { TabPlacement } from "./tabs-rules.js";
export {
	TabsStore,
	type TabsStoreDeps,
	type TabsStoreProps,
	type TabsTabEntry,
	type TabsTabSource,
} from "./tabs-store.svelte.js";
export {
	TabsTabStore,
	type TabsTabStoreDeps,
	type TabsTabStoreProps,
} from "./tabs-tab-store.svelte.js";
export type {
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootChangeEventDetails,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
} from "./tabs-types.js";
