// Collapsible's styling hooks on the web: the data attributes and CSS variables its parts render,
// and how state maps to them.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type { CollapsibleRootState } from "./collapsible-types.js";

/** The data attributes Collapsible.Root renders. */
export const CollapsibleRootDataAttributes = {
	/** Present when the collapsible is open. */
	open: "data-open",
	/** Present when the collapsible is closed. */
	closed: "data-closed",
	/** Present when the collapsible begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the collapsible is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The data attributes Collapsible.Trigger renders. */
export const CollapsibleTriggerDataAttributes = {
	/** Present when the collapsible panel is open. */
	panelOpen: "data-panel-open",
	/** Present when the trigger or the collapsible is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes Collapsible.Panel renders. */
export const CollapsiblePanelDataAttributes = {
	/** Present when the collapsible panel is open. */
	open: CollapsibleRootDataAttributes.open,
	/** Present when the collapsible panel is closed. */
	closed: CollapsibleRootDataAttributes.closed,
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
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

const PANEL_OPEN = { [CollapsiblePanelDataAttributes.open]: "" };
const PANEL_CLOSED = { [CollapsiblePanelDataAttributes.closed]: "" };
const TRIGGER_OPEN = { [CollapsibleTriggerDataAttributes.panelOpen]: "" };

/** Root and Panel: `data-open` or `data-closed`, and the transition status. */
export const collapsibleStateMapping: StateAttributesMapping<CollapsibleRootState> = {
	open: (value) => (value ? PANEL_OPEN : PANEL_CLOSED),
	...transitionStatusMapping,
};

/** Trigger: `data-panel-open` while open, and the transition status. */
export const collapsibleTriggerStateMapping: StateAttributesMapping<CollapsibleRootState> = {
	open: (value) => (value ? TRIGGER_OPEN : null),
	...transitionStatusMapping,
};
