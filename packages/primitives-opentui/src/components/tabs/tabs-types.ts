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
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { OpenTUITypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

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

export type TabsRootChangeEventDetails = PlatformTabsRootChangeEventDetails<OpenTUITypes>;

/** A part on a box: the box's options and the part's state. */
type BoxProps<State> = SohedraComponentProps<OpenTUIElements["box"], State>;

export interface TabsRootProps extends BoxProps<TabsRootState> {
	/**
	 * The value of the currently active `Tab`. Use when the component is controlled. When the value
	 * is `null`, no Tab will be active.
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

export interface TabsListProps extends BoxProps<TabsListState> {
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

export interface TabsTabProps extends Omit<
	SohedraComponentProps<PressableAttributes<OpenTUIElements["box"]>, TabsTabState>,
	"id"
> {
	/** The id of the tab's box; without one, the tab makes its own. */
	id?: string | undefined;
	/** The value of the Tab. */
	value: TabsTabValue;
	/** Whether the Tab is disabled. */
	disabled?: boolean | undefined;
}

export interface TabsPanelProps extends BoxProps<TabsPanelState> {
	/** The value of the TabPanel. It will be shown when the Tab with the corresponding value is active. */
	value: TabsTabValue;
	/**
	 * Whether to keep the panel rendered while it is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** Tabs.Indicator: a box the part places over the active tab, which `children` fills. */
export type TabsIndicatorProps = BoxProps<TabsIndicatorState>;
