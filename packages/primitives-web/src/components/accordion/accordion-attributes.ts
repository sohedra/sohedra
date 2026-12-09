// Accordion's styling hooks on the web: the data attributes and CSS variables its parts render,
// and how state maps to them.

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import { CollapsibleRootDataAttributes } from "../collapsible/collapsible-attributes.js";
import type { AccordionPanelState, AccordionRootState } from "./accordion-types.js";

/** The data attributes Accordion.Root renders. */
export const AccordionRootDataAttributes = {
	/** Present when the accordion is disabled. */
	disabled: "data-disabled",
	/** Indicates the orientation of the accordion. */
	orientation: "data-orientation",
} as const;

/** The data attributes Accordion.Item renders. */
export const AccordionItemDataAttributes = {
	/**
	 * Indicates the index of the accordion item.
	 * @type {number}
	 */
	index: "data-index",
	/** Present when the accordion item is disabled. */
	disabled: "data-disabled",
	/** Present when the accordion item is open. */
	open: "data-open",
} as const;

/** The data attributes Accordion.Header renders. */
export const AccordionHeaderDataAttributes = {
	/**
	 * Indicates the index of the accordion item.
	 * @type {number}
	 */
	index: "data-index",
	/** Present when the accordion item is disabled. */
	disabled: "data-disabled",
	/** Present when the accordion item is open. */
	open: "data-open",
} as const;

/** The data attributes Accordion.Trigger renders. */
export const AccordionTriggerDataAttributes = {
	/**
	 * Indicates the index of the accordion item.
	 * @type {number}
	 */
	index: "data-index",
	/** Present when the accordion panel is open. */
	panelOpen: "data-panel-open",
	/** Present when the trigger or its accordion item is disabled. */
	disabled: "data-disabled",
} as const;

/** The data attributes Accordion.Panel renders. */
export const AccordionPanelDataAttributes = {
	/**
	 * Indicates the index of the accordion item.
	 * @type {number}
	 */
	index: "data-index",
	/** Present when the accordion panel is open. */
	open: "data-open",
	/** Indicates the orientation of the accordion. */
	orientation: "data-orientation",
	/** Present when the accordion item is disabled. */
	disabled: "data-disabled",
	/** Present when the panel begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the panel is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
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

const OPEN = { [AccordionItemDataAttributes.open]: "" };
const CLOSED = { [CollapsibleRootDataAttributes.closed]: "" };
const PANEL_OPEN = { [AccordionTriggerDataAttributes.panelOpen]: "" };

/** Root: the value is not an attribute. */
export const accordionRootStateMapping: StateAttributesMapping<AccordionRootState> = {
	value: () => null,
};

/** Item, Header and Panel: `data-open` or `data-closed`, `data-index`, the transition status. */
export const accordionStateMapping: StateAttributesMapping<AccordionPanelState> = {
	open: (value) => (value ? OPEN : CLOSED),
	index: (value) => ({ [AccordionItemDataAttributes.index]: String(value) }),
	...transitionStatusMapping,
	value: () => null,
};

/** Trigger: `data-panel-open` while open instead of `data-open` or `data-closed`. */
export const accordionTriggerStateMapping: StateAttributesMapping<AccordionPanelState> = {
	...accordionStateMapping,
	open: (value) => (value ? PANEL_OPEN : null),
};
