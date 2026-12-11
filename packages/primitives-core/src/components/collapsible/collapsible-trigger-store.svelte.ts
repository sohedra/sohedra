import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { collapsibleTriggerState } from "./collapsible-rules.js";
import type { CollapsibleStore } from "./collapsible-store.svelte.js";
import type {
	CollapsibleRootChangeEventDetails,
	CollapsibleTriggerState,
	CollapsibleTriggerView,
	CollapsibleTriggerStoreProps,
	CollapsibleTriggerStoreDeps,
} from "./collapsible-types.js";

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
