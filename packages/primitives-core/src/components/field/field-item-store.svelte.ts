import type { FieldItemView, FieldRootView } from "../../foundation/form/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { FieldItemState, FieldItemStoreProps, FieldItemStoreDeps } from "./field-types.js";

/** A Field.Item: disabled when its field is, or by its own prop. */
export class FieldItemStore<T extends PlatformTypes = PlatformTypes> implements FieldItemView {
	// 1. Inputs
	readonly #props: () => FieldItemStoreProps;
	readonly #field: FieldRootView<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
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
