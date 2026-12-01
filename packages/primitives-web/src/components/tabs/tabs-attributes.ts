// Tabs' styling hooks on the web: the data attributes and CSS variables its parts render, and how
// state maps to them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type {
	TabsIndicatorState,
	TabsPanelState,
	TabsRootState,
	TabsTabPosition,
	TabsTabSize,
} from "./tabs-types.js";

/** The data attributes Tabs.Root renders. */
export const TabsRootDataAttributes = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: "data-activation-direction",
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
} as const;

/** The data attributes Tabs.List renders. */
export const TabsListDataAttributes = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootDataAttributes.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootDataAttributes.orientation,
} as const;

/** The data attributes Tabs.Tab renders. */
export const TabsTabDataAttributes = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootDataAttributes.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootDataAttributes.orientation,
	/** Present when the tab is disabled. */
	disabled: "data-disabled",
	/** Present when the tab is active. */
	active: "data-active",
} as const;

/** The data attributes Tabs.Panel renders. */
export const TabsPanelDataAttributes = {
	/** Indicates the index of the tab panel. */
	index: "data-index",
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootDataAttributes.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootDataAttributes.orientation,
	/** Present when the panel is hidden. */
	hidden: "data-hidden",
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Tabs.Indicator renders. */
export const TabsIndicatorDataAttributes = {
	/**
	 * Indicates the direction of the activation (based on the previous active tab).
	 * @type {'left' | 'right' | 'up' | 'down' | 'none'}
	 */
	activationDirection: TabsRootDataAttributes.activationDirection,
	/**
	 * Indicates the orientation of the tabs.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: TabsRootDataAttributes.orientation,
} as const;

/** The CSS variables Tabs.Indicator sets while a tab is active. */
export const TabsIndicatorCssVariables = {
	/** Indicates the distance on the left side from the parent's container if the tab is active. */
	activeTabLeft: "--active-tab-left",
	/** Indicates the distance on the right side from the parent's container if the tab is active. */
	activeTabRight: "--active-tab-right",
	/** Indicates the distance on the top side from the parent's container if the tab is active. */
	activeTabTop: "--active-tab-top",
	/** Indicates the distance on the bottom side from the parent's container if the tab is active. */
	activeTabBottom: "--active-tab-bottom",
	/** Indicates the width of the tab if it is active. */
	activeTabWidth: "--active-tab-width",
	/** Indicates the height of the tab if it is active. */
	activeTabHeight: "--active-tab-height",
} as const;

/** The active tab's position and size as the indicator's inline style, or `undefined` without one. */
export function getTabsIndicatorStyle(
	position: TabsTabPosition | null,
	size: TabsTabSize | null,
): string | undefined {
	if (!position || !size) {
		return undefined;
	}
	return [
		`${TabsIndicatorCssVariables.activeTabLeft}: ${position.left}px`,
		`${TabsIndicatorCssVariables.activeTabRight}: ${position.right}px`,
		`${TabsIndicatorCssVariables.activeTabTop}: ${position.top}px`,
		`${TabsIndicatorCssVariables.activeTabBottom}: ${position.bottom}px`,
		`${TabsIndicatorCssVariables.activeTabWidth}: ${size.width}px`,
		`${TabsIndicatorCssVariables.activeTabHeight}: ${size.height}px`,
	].join("; ");
}

/** Root, List and Tab: `data-activation-direction` names the direction. */
export const tabsStateMapping: StateAttributesMapping<TabsRootState> = {
	tabActivationDirection: (direction) => ({
		[TabsRootDataAttributes.activationDirection]: direction,
	}),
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
