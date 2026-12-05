import { LabelableControlId } from "../../foundation/form/index.js";
import {
	createChangeEventDetails,
	partId,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import type { SelectStore } from "./select-store.svelte.js";
import type { SelectTriggerState } from "./select-types.js";

/** The Select.Trigger props the store reads. */
export interface SelectTriggerStoreProps {
	/** The `id` prop: the trigger's id, else the select's. */
	readonly id: string | null | undefined;
	/** The `disabled` prop. */
	readonly disabled: boolean;
}

/** What a trigger is given once, when it is built. */
export interface SelectTriggerStoreDeps<T extends PlatformTypes> {
	/** The select the trigger opens. */
	readonly select: SelectStore<T>;
	/** The trigger's generated id, which its labelable names when the `id` prop is unset. */
	readonly defaultId: string;
}

/** What the platform saw of the release of a press that opened the select. */
export interface SelectPressReleaseSource {
	/** Whether the release landed outside the trigger, its bounds and the popup. */
	readonly outside: boolean;
}

/** A select trigger's id, its place in its labelable, and its state. */
export class SelectTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => SelectTriggerStoreProps;
	readonly #select: SelectStore<T>;

	// 2. Owned objects
	/** The trigger's own `id` in its labelable: a Field's label names it. */
	readonly controlId: LabelableControlId;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the trigger ignores user interaction: its own prop, or its select's. */
	readonly disabled: boolean = $derived.by(() => this.#select.disabled || this.#props().disabled);
	/** The trigger's id: the `id` prop, else the select's. */
	readonly id: string = $derived.by(() => partId(this.#props().id, this.#select.id));
	/** The Trigger part's state. */
	readonly state: SelectTriggerState = $derived.by(() => {
		const select = this.#select;
		return {
			...select.field.state,
			open: select.popup.open,
			disabled: this.disabled,
			value: select.selection.current,
			readOnly: select.readOnly,
			popupSide: select.popupSide,
			placeholder: !select.selection.hasSelectedValue,
		};
	});

	/** Pure: reads no context. */
	constructor(props: () => SelectTriggerStoreProps, deps: SelectTriggerStoreDeps<T>) {
		this.#props = props;
		this.#select = deps.select;
		this.controlId = new LabelableControlId(() => ({ id: props().id }), {
			labelable: deps.select.labelable,
			defaultId: deps.defaultId,
		});
	}

	// 4. Intents
	/**
	 * The press that opened the select was released: released outside, it cancels the opening.
	 * Returns whether the select closed.
	 */
	releasePress = (
		event: PlatformEvent<T, typeof REASONS.cancelOpen>,
		source: SelectPressReleaseSource,
	): boolean =>
		source.outside &&
		this.#select.popup.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, event));

	// 5. Lifetime
	/** Registers the trigger's id with its labelable. Called once by Select.Trigger. */
	connect(): void {
		this.controlId.connect();
	}
}
