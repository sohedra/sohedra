// Collapsible's styling hooks on Lynx: the classes and CSS variables its parts render,
// and how state maps to them.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type { CollapsibleRootState } from "./collapsible-types.js";

/** The classes Collapsible.Root renders. */
export const CollapsibleRootClasses = {
	/** Present when the collapsible is open. */
	open: "ui-open",
	/** Present when the collapsible is closed. */
	closed: "ui-closed",
	/** Present when the collapsible begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the collapsible is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The classes Collapsible.Trigger renders. */
export const CollapsibleTriggerClasses = {
	/** Present when the collapsible panel is open. */
	panelOpen: "ui-panel-open",
	/** Present when the trigger or the collapsible is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes Collapsible.Panel renders. */
export const CollapsiblePanelClasses = {
	/** Present when the collapsible panel is open. */
	open: CollapsibleRootClasses.open,
	/** Present when the collapsible panel is closed. */
	closed: CollapsibleRootClasses.closed,
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The CSS variables Collapsible.Panel sets. */
export const CollapsiblePanelCssVariables = {
	/**
	 * The collapsible panel's height.
	 * @type {number}
	 */
	collapsiblePanelHeight: "--collapsible-panel-height",
	/**
	 * The collapsible panel's width.
	 * @type {number}
	 */
	collapsiblePanelWidth: "--collapsible-panel-width",
} as const;

/** Root and Panel: `ui-open` or `ui-closed`, and the transition status. */
export const collapsibleStateMapping: StateAttributesMapping<CollapsibleRootState> = {
	open: (value) => (value ? CollapsibleRootClasses.open : CollapsibleRootClasses.closed),
	...transitionStatusMapping,
};

/** Trigger: `ui-panel-open` while open, and the transition status. */
export const collapsibleTriggerStateMapping: StateAttributesMapping<CollapsibleRootState> = {
	open: (value) => (value ? CollapsibleTriggerClasses.panelOpen : null),
	...transitionStatusMapping,
};
