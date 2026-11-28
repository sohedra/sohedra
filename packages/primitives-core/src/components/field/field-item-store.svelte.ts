import type { FieldItemView, FieldRootView } from "../../foundation/form/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { FieldItemState } from "./field-types.js";

/** The Field.Item props the store reads. */
export interface FieldItemStoreProps {
	/** Whether the item's control ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What an item is given once, when it is built. */
export interface FieldItemStoreDeps<T extends PlatformTypes> {
	/** The field the item belongs to. */
	readonly field: FieldRootView<T>;
}

/** A Field.Item: disabled when its field is, or by its own prop. */
export class FieldItemStore<T extends PlatformTypes = PlatformTypes> implements FieldItemView {
	// 1. Inputs
	readonly #props: () => FieldItemStoreProps;
	readonly #field: FieldRootView<T>;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the item is disabled: its field's or its own prop. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || (this.#props().disabled ?? false),
	);
	/** Field.Item's state. */
	readonly state: FieldItemState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
	}));

	/** Pure: reads no context. */
	constructor(props: () => FieldItemStoreProps, deps: FieldItemStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
	}
}
