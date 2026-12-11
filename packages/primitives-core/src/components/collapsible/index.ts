// Collapsible's stores, panel rules and types, as the platforms import them (Accordion's items too).
export { CollapsiblePanelStore } from "./collapsible-panel-store.svelte.js";
export {
	AUTO_DIMENSIONS,
	collapsibleTriggerState,
	hasSize,
	inMotion,
	isAuto,
	mergeSize,
	publishesSize,
	SIZE_WAIT_LIMIT,
	sizePhaseStep,
} from "./collapsible-rules.js";
export { CollapsibleStore } from "./collapsible-store.svelte.js";
export { CollapsibleTriggerStore } from "./collapsible-trigger-store.svelte.js";
export type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootState,
	CollapsibleTriggerState,
	PanelDimensions,
	PanelMotion,
	CollapsiblePanelStoreDeps,
	CollapsiblePanelStoreProps,
	PanelSizePhase,
	CollapsibleStoreDeps,
	CollapsibleStoreProps,
	CollapsibleTriggerStoreDeps,
	CollapsibleTriggerStoreProps,
	CollapsibleTriggerView,
} from "./collapsible-types.js";
