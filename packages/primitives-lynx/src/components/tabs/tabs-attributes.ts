// Tabs' styling hooks on Lynx: the classes its parts render, and how
// state maps to them. A name that takes a value is the start of its class:
// `ui-orientation` is `ui-orientation-vertical`.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type { TabsIndicatorState, TabsPanelState, TabsRootState } from "./tabs-types.js";

/** The classes Tabs.Root renders. */
export const TabsRootClasses = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: "ui-activation-direction",
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "ui-orientation",
} as const;

/** The classes Tabs.List renders. */
export const TabsListClasses = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootClasses.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootClasses.orientation,
} as const;

/** The classes Tabs.Tab renders. */
export const TabsTabClasses = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootClasses.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootClasses.orientation,
	/** Present when the tab is disabled. */
	disabled: "ui-disabled",
	/** Present when the tab is active. */
	active: "ui-active",
} as const;

/** The classes Tabs.Panel renders. */
export const TabsPanelClasses = {
	/** Indicates the index of the tab panel. */
	index: "ui-index",
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootClasses.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootClasses.orientation,
	/** Present when the panel is hidden. */
	hidden: "ui-hidden",
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Tabs.Indicator renders. */
export const TabsIndicatorClasses = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootClasses.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootClasses.orientation,
} as const;

/** Root, List and Tab: `data-activation-direction` names the direction. */
export const tabsStateMapping: StateAttributesMapping<TabsRootState> = {
	tabActivationDirection: (direction) => `${TabsRootClasses.activationDirection}-${direction}`,
};

/** Panel: the direction, and the transition status. */
export const tabsPanelStateMapping: StateAttributesMapping<TabsPanelState> = {
	...tabsStateMapping,
	...transitionStatusMapping,
};

/** Indicator: the direction; the active tab's position and size are CSS variables instead. */
export const tabsIndicatorStateMapping: StateAttributesMapping<TabsIndicatorState> = {
	...tabsStateMapping,
	activeTabPosition: () => null,
	activeTabSize: () => null,
};
