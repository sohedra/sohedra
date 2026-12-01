import TabsIndicator from "./tabs-indicator.svelte";
import TabsList from "./tabs-list.svelte";
import TabsPanel from "./tabs-panel.svelte";
import TabsRoot from "./tabs-root.svelte";
import TabsTab from "./tabs-tab.svelte";
import type {
	TabsIndicatorProps,
	TabsIndicatorState,
	TabsListProps,
	TabsListState,
	TabsPanelProps,
	TabsPanelState,
	TabsRootChangeEventDetails,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootProps,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabProps,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
} from "./tabs-types.js";

/** Groups the tabs and the corresponding panels. Renders a `<div>` element. */
export const Root = TabsRoot;
export declare namespace Root {
	export type State = TabsRootState;
	export type Props = TabsRootProps;
	export type Orientation = TabsRootOrientation;
	export type ChangeEventReason = TabsRootChangeEventReason;
	export type ChangeEventDetails = TabsRootChangeEventDetails;
}

/** Groups the individual tab buttons. Renders a `<div>` element. */
export const List = TabsList;
export declare namespace List {
	export type State = TabsListState;
	export type Props = TabsListProps;
}

/**
 * An individual interactive tab button that toggles the corresponding panel. Renders a `<button>`
 * element.
 */
export const Tab = TabsTab;
export declare namespace Tab {
	export type Value = TabsTabValue;
	export type ActivationDirection = TabsTabActivationDirection;
	export type Position = TabsTabPosition;
	export type Size = TabsTabSize;
	export type Metadata = TabsTabMetadata;
	export type State = TabsTabState;
	export type Props = TabsTabProps;
}

/** A panel displayed when the corresponding tab is active. Renders a `<div>` element. */
export const Panel = TabsPanel;
export declare namespace Panel {
	export type State = TabsPanelState;
	export type Props = TabsPanelProps;
}

/**
 * A visual indicator that can be styled to match the position of the currently active tab.
 * Renders a `<span>` element.
 */
export const Indicator = TabsIndicator;
export declare namespace Indicator {
	export type State = TabsIndicatorState;
	export type Props = TabsIndicatorProps;
}
