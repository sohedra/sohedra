import type { OpenTUIElements } from "@sohedra/opentui/elements";
import type {
	TabsRootChangeEventDetails as PlatformTabsRootChangeEventDetails,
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
import type { Snippet } from "svelte";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

export type {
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

/** A box's options, except what a part sets itself. */
type BoxProps = Omit<
	OpenTUIElements["box"],
	"focusable" | "focused" | "onKeyDown" | "onMouseDown" | "onMouseUp" | "onMouseOut"
>;

export interface TabsRootProps extends BoxProps {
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
	/** The list and the panels. */
	children?: Snippet | undefined;
}

export interface TabsListProps extends BoxProps {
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
	/** The tabs. */
	children?: Snippet | undefined;
}

export interface TabsTabProps extends BoxProps {
	/** The value of the Tab. */
	value: TabsTabValue;
	/** Whether the Tab is disabled. */
	disabled?: boolean | undefined;
	/** What the tab shows, such as its `<text>`. */
	children?: Snippet | undefined;
}

export interface TabsPanelProps extends BoxProps {
	/** The value of the TabPanel. It will be shown when the Tab with the corresponding value is active. */
	value: TabsTabValue;
	/**
	 * Whether to keep the panel rendered while it is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
	/** What the panel shows. */
	children?: Snippet | undefined;
}
