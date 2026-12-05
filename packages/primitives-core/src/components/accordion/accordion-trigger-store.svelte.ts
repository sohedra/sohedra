import type { PlatformTypes } from "../../foundation/kernel/index.js";
import {
	type CollapsibleRootChangeEventDetails,
	type CollapsibleStore,
	collapsibleTriggerState,
	type CollapsibleTriggerView,
} from "../collapsible/index.js";
import type { AccordionItemStore } from "./accordion-item-store.svelte.js";
import type { AccordionTriggerState } from "./accordion-types.js";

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

/** An Accordion.Trigger's own `disabled`, its state, and its press. */
export class AccordionTriggerStore<
	T extends PlatformTypes = PlatformTypes,
> implements CollapsibleTriggerView<T> {
	// 1. Inputs
	readonly #props: () => AccordionTriggerStoreProps;
	readonly #item: AccordionItemStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the trigger ignores presses: its own `disabled`, or its item's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.#item.disabled,
	);
	/** The Trigger part's state. */
	readonly state: AccordionTriggerState = $derived.by(() =>
		collapsibleTriggerState(this.#item.state, this.disabled),
	);

	/** Pure: reads no context. */
	constructor(props: () => AccordionTriggerStoreProps, deps: AccordionTriggerStoreDeps<T>) {
		this.#props = props;
		this.#item = deps.item;
	}

	/** The item's collapsible, which the trigger opens and closes. */
	get collapsible(): CollapsibleStore<T> {
		return this.#item.collapsible;
	}

	// 4. Intents
	/** A press on the trigger: proposes the opposite open state, refused while disabled. */
	toggle = (details: CollapsibleRootChangeEventDetails<T>): boolean =>
		!this.disabled && this.#item.collapsible.toggle(details);
}
