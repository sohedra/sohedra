import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { collapsibleTriggerState } from "./collapsible-rules.js";
import type { CollapsibleStore } from "./collapsible-store.svelte.js";
import type {
	CollapsibleRootChangeEventDetails,
	CollapsibleTriggerState,
} from "./collapsible-types.js";

/** What a collapsible's trigger wiring reads of its trigger (Collapsible.Trigger, Accordion.Trigger). */
export interface CollapsibleTriggerView<T extends PlatformTypes = PlatformTypes> {
	/** The collapsible the trigger opens and closes. */
	readonly collapsible: CollapsibleStore<T>;
	/** Whether the trigger ignores presses. */
	readonly disabled: boolean;
	/** A press on the trigger: proposes the opposite open state, refused while disabled. */
	readonly toggle: (details: CollapsibleRootChangeEventDetails<T>) => boolean;
}

/** The Collapsible.Trigger props the store reads. */
export interface CollapsibleTriggerStoreProps {
	/** The `disabled` prop: disables the trigger on its own, beside its collapsible's. */
	readonly disabled: boolean | null | undefined;
}

/** What a trigger is given once, when it is built. */
export interface CollapsibleTriggerStoreDeps<T extends PlatformTypes> {
	/** The collapsible the trigger opens and closes. */
	readonly collapsible: CollapsibleStore<T>;
}

/** A Collapsible.Trigger's own `disabled`, its state, and its press. */
export class CollapsibleTriggerStore<
	T extends PlatformTypes = PlatformTypes,
> implements CollapsibleTriggerView<T> {
	// 1. Inputs
	readonly #props: () => CollapsibleTriggerStoreProps;
	/** The collapsible the trigger opens and closes. */
	readonly collapsible: CollapsibleStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the trigger ignores presses: its own `disabled` or its collapsible's. */
	readonly disabled: boolean = $derived.by(
		() => (this.#props().disabled ?? false) || this.collapsible.disabled,
	);
	/** The Trigger part's state. */
	readonly state: CollapsibleTriggerState = $derived.by(() =>
		collapsibleTriggerState(this.collapsible.state, this.disabled),
	);

	/** Pure: reads no context. */
	constructor(props: () => CollapsibleTriggerStoreProps, deps: CollapsibleTriggerStoreDeps<T>) {
		this.#props = props;
		this.collapsible = deps.collapsible;
	}

	// 4. Intents
	/** A press on the trigger: proposes the opposite open state, refused while disabled. */
	toggle = (details: CollapsibleRootChangeEventDetails<T>): boolean =>
		!this.disabled && this.collapsible.toggle(details);
}
