import type {
	TabsRootChangeEventDetails as PlatformTabsRootChangeEventDetails,
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
} from "@sohedra/primitives-core/tabs";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type TabsRootChangeEventDetails = PlatformTabsRootChangeEventDetails<LynxTypes>;

/** A part on a view: the view's attributes and the part's state. */
type ViewProps<State> = SohedraComponentProps<LynxElements["view"], State>;

/** The props of Tabs.Root. */
export interface TabsRootProps extends ViewProps<TabsRootState> {
	/**
	 * The value of the currently active `Tab` (`bind:value`). Use when the component is controlled.
	 * When the value is `null`, no Tab will be active.
	 */
	value?: TabsTabValue;
	/**
	 * The default value. Use when the component is not controlled. When the value is `null`, no Tab
	 * will be active.
	 * @default 0
	 */
	defaultValue?: TabsTabValue;
	/**
	 * The component orientation (layout flow direction).
	 * @default 'horizontal'
	 */
	orientation?: TabsRootOrientation | undefined;
	/** Callback invoked when new value is being set. */
	onValueChange?:
		| ((value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void)
		| undefined;
}

/** The props of Tabs.List. */
export interface TabsListProps extends ViewProps<TabsListState> {
	/**
	 * Whether to automatically change the active tab on arrow key focus. Otherwise, tabs will be
	 * activated using Enter or Space key press.
	 * @default false
	 */
	activateOnFocus?: boolean | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item when the end of the list is reached
	 * while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
}

/** The props of Tabs.Tab. */
export interface TabsTabProps extends Omit<
	SohedraComponentProps<PressableAttributes<LynxElements["view"]>, TabsTabState>,
	"id"
> {
	/** The id of the tab's view; without one, the tab makes its own. */
	id?: string | undefined;
	/** The value of the Tab. */
	value: TabsTabValue;
	/** Whether the Tab is disabled. */
	disabled?: boolean | undefined;
}

/** The props of Tabs.Panel. */
export interface TabsPanelProps extends ViewProps<TabsPanelState> {
	/** The value of the TabPanel. It will be shown when the Tab with the corresponding value is active. */
	value: TabsTabValue;
	/**
	 * Whether to keep the panel rendered while it is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Tabs.Indicator: a view the part places over the active tab. */
export type TabsIndicatorProps = ViewProps<TabsIndicatorState>;
