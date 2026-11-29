import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The values of an accordion's open items. */
export type AccordionValue<Value = unknown> = Value[];

/** The state of Accordion.Root, which its `render` snippet, `class` and `style` receive. */
export interface AccordionRootState<Value = unknown> {
	/**
	 * The current value.
	 * Treat it as read-only: it may be a shared frozen array when no value is set.
	 */
	value: AccordionValue<Value>;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/**
	 * The component orientation.
	 *
	 * Deprecated following the [APG guidance update](https://github.com/w3c/aria-practices/pull/3434)
	 * to remove roving focus.
	 *
	 * This state no longer affects keyboard focus behavior.
	 * @deprecated
	 */
	orientation: Orientation;
}

/** The state of Accordion.Item: the root's, with the item's own. */
export interface AccordionItemState extends AccordionRootState {
	/** Whether the accordion item's panel is currently hidden. */
	hidden: boolean;
	/** The item index. */
	index: number;
	/** Whether the component is open. */
	open: boolean;
}

/** Accordion.Header's state: the item's. */
export interface AccordionHeaderState extends AccordionItemState {}

/** Accordion.Trigger's state: the item's. */
export interface AccordionTriggerState extends AccordionItemState {}

/** Accordion.Panel's state: the item's, with the panel's transition status. */
export interface AccordionPanelState extends AccordionItemState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the accordion's value changed. */
export type AccordionRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type AccordionRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	AccordionRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** Why an accordion item opened or closed. */
export type AccordionItemChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type AccordionItemChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	AccordionItemChangeEventReason | T["reasons"],
	{},
	T
>;
