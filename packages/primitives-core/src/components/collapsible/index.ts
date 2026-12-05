// Collapsible's stores, panel rules and types, as the platforms import them (Accordion's items too).
export {
	CollapsiblePanelStore,
	type CollapsiblePanelStoreDeps,
	type CollapsiblePanelStoreProps,
} from "./collapsible-panel-store.svelte.js";
export {
	AUTO_DIMENSIONS,
	collapsibleTriggerState,
	hasSize,
	inMotion,
	isAuto,
	mergeSize,
	type PanelSizePhase,
	publishesSize,
	SIZE_WAIT_LIMIT,
	sizePhaseStep,
} from "./collapsible-rules.js";
export {
	CollapsibleStore,
	type CollapsibleStoreDeps,
	type CollapsibleStoreProps,
} from "./collapsible-store.svelte.js";
export {
	CollapsibleTriggerStore,
	type CollapsibleTriggerStoreDeps,
	type CollapsibleTriggerStoreProps,
	type CollapsibleTriggerView,
} from "./collapsible-trigger-store.svelte.js";
export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
	PanelDimensions,
	PanelMotion,
} from "./collapsible-types.js";
