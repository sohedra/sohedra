import type { OrderedItems } from "../../foundation/collection/index.js";
import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
	Bound,
	OrderService,
	Scheduler,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { AccordionItemStore } from "./accordion-item-store.svelte.js";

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

/** The Accordion.Root props the store reads. */
export interface AccordionStoreProps<T extends PlatformTypes, Value> {
	/** The values of the items open at first. */
	readonly defaultValue: AccordionValue<Value> | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: AccordionValue<Value>, details: AccordionRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the accordion ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether several items may be open at once. */
	readonly multiple: boolean | undefined;
	/** The accordion's orientation, a styling hook only. */
	readonly orientation: Orientation | undefined;
	/** Whether closed panels stay in the document for find-in-page. */
	readonly hiddenUntilFound: boolean | undefined;
	/** Whether closed panels stay in the document. */
	readonly keepMounted: boolean | undefined;
}

/** What an accordion is given once, when it is built. */
export interface AccordionStoreDeps<T extends PlatformTypes, Value> {
	/** The `value` binding. */
	readonly value: Bound<AccordionValue<Value> | undefined>;
	/** The platform's document order, which sorts the items. */
	readonly order: OrderService<T>;
	/** The platform's frames, which time each item's presence. */
	readonly scheduler: Scheduler;
}

/** What an accordion's items and panels read of it, whatever its value type. */
export interface AccordionRootView<T extends PlatformTypes = PlatformTypes> {
	/** The items in document order, which gives each its index. */
	readonly collection: OrderedItems<T>;
	/** The platform's frames, which time the items' presence. */
	readonly scheduler: Scheduler;
	/** Whether the accordion ignores user interaction. */
	readonly disabled: boolean;
	/** Whether closed panels stay in the document. */
	readonly keepMounted: boolean;
	/** Whether closed panels stay in the document for find-in-page. */
	readonly hiddenUntilFound: boolean;
	/** Accordion.Root's state. */
	readonly state: AccordionRootState;
	/** Whether the item with `value` is open. */
	isOpen(value: unknown): boolean;
	/** The item with `value` asks to open or close; returns `false` when refused. */
	setItemOpen(value: unknown, open: boolean, details: AccordionRootChangeEventDetails<T>): boolean;
}

/** The Accordion.Item props the store reads. */
export interface AccordionItemStoreProps<T extends PlatformTypes> {
	/** The item's value: the one the accordion's value holds while it is open. */
	readonly value: unknown;
	/** Whether the item ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Called with a proposed open state, before the accordion is asked. */
	readonly onOpenChange:
		| ((open: boolean, details: AccordionItemChangeEventDetails<T>) => void)
		| undefined;
}

/** The ids an item generates for the parts that don't set their own. */
export interface AccordionItemIds {
	/** The item's value when it has none. */
	readonly value: string;
	/** The trigger's id. */
	readonly trigger: string;
	/** The panel's id. */
	readonly panel: string;
}

/** What an item is given once, when it is built. */
export interface AccordionItemStoreDeps<T extends PlatformTypes> {
	/** The accordion the item belongs to. */
	readonly root: AccordionRootView<T>;
	/** The ids the item generated once. */
	readonly ids: AccordionItemIds;
}

/** The Accordion.Trigger props the store reads. */
export interface AccordionTriggerStoreProps {
	/** The `disabled` prop: the trigger is disabled with it or with its item. */
	readonly disabled: boolean | null | undefined;
}

/** What a trigger is given once, when it is built. */
export interface AccordionTriggerStoreDeps<T extends PlatformTypes> {
	/** The item the trigger opens and closes. */
	readonly item: AccordionItemStore<T>;
}
