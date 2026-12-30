// Accordion's styling hooks on Lynx: the classes and CSS variables its parts render,
// and how state maps to them.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import { CollapsibleRootClasses } from "../collapsible/collapsible-attributes.js";
import type { AccordionPanelState, AccordionRootState } from "./accordion-types.js";

/** The classes Accordion.Root renders. */
export const AccordionRootClasses = {
	/** Present when the accordion is disabled. */
	disabled: "ui-disabled",
	/** Followed by the orientation of the accordion: `ui-orientation-vertical`. */
	orientation: "ui-orientation",
} as const;

/** The classes Accordion.Item renders. */
export const AccordionItemClasses = {
	/**
	 * Followed by the index of the accordion item: `ui-index-0`.
	 */
	index: "ui-index",
	/** Present when the accordion item is disabled. */
	disabled: "ui-disabled",
	/** Present when the accordion item is open. */
	open: "ui-open",
} as const;

/** The classes Accordion.Header renders. */
export const AccordionHeaderClasses = {
	/**
	 * Followed by the index of the accordion item: `ui-index-0`.
	 */
	index: "ui-index",
	/** Present when the accordion item is disabled. */
	disabled: "ui-disabled",
	/** Present when the accordion item is open. */
	open: "ui-open",
} as const;

/** The classes Accordion.Trigger renders. */
export const AccordionTriggerClasses = {
	/**
	 * Followed by the index of the accordion item: `ui-index-0`.
	 */
	index: "ui-index",
	/** Present when the accordion panel is open. */
	panelOpen: "ui-panel-open",
	/** Present when the trigger or its accordion item is disabled. */
	disabled: "ui-disabled",
} as const;

/** The classes Accordion.Panel renders. */
export const AccordionPanelClasses = {
	/**
	 * Followed by the index of the accordion item: `ui-index-0`.
	 */
	index: "ui-index",
	/** Present when the accordion panel is open. */
	open: "ui-open",
	/** Followed by the orientation of the accordion: `ui-orientation-vertical`. */
	orientation: "ui-orientation",
	/** Present when the accordion item is disabled. */
	disabled: "ui-disabled",
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The CSS variables Accordion.Panel sets. */
export const AccordionPanelCssVariables = {
	/**
	 * The accordion panel's height.
	 * @type {number}
	 */
	accordionPanelHeight: "--accordion-panel-height",
	/**
	 * The accordion panel's width.
	 * @type {number}
	 */
	accordionPanelWidth: "--accordion-panel-width",
} as const;

/** Root: the value is not a class. */
export const accordionRootStateMapping: StateAttributesMapping<AccordionRootState> = {
	value: () => null,
};

/** Item, Header and Panel: `ui-open` or `ui-closed`, `ui-index`, the transition status. */
export const accordionStateMapping: StateAttributesMapping<AccordionPanelState> = {
	open: (value) => (value ? AccordionItemClasses.open : CollapsibleRootClasses.closed),
	index: (value) => `${AccordionItemClasses.index}-${value}`,
	...transitionStatusMapping,
	value: () => null,
};

/** Trigger: `ui-panel-open` while open instead of `ui-open` or `ui-closed`. */
export const accordionTriggerStateMapping: StateAttributesMapping<AccordionPanelState> = {
	...accordionStateMapping,
	open: (value) => (value ? AccordionTriggerClasses.panelOpen : null),
};
