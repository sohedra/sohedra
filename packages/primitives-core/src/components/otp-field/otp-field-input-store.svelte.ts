import { CollectionItem } from "../../foundation/collection/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { OTPFieldStore } from "./otp-field-store.svelte.js";

/** What an OTPField.Input is given once, when it is built. */
export interface OTPFieldInputStoreDeps<T extends PlatformTypes> {
	/** The field the slot belongs to. */
	readonly otpField: OTPFieldStore<T>;
}

/**
 * An OTPField.Input's place among the field's slots. It is also the token by which the slot holds
 * its share of the field's focused state.
 */
export class OTPFieldInputStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #otpField: OTPFieldStore<T>;

	// 2. Owned objects
	/** The slot's place among the field's slots: render order until it registers, then document order. */
	readonly entry: CollectionItem<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The slot's index. */
	readonly index: number = $derived.by(() => this.entry.index);
	/** Whether the slot ignores user interaction: its field's state. */
	readonly disabled: boolean = $derived.by(() => this.#otpField.disabled);

	/** Pure: reads no context. */
	constructor(deps: OTPFieldInputStoreDeps<T>) {
		this.#otpField = deps.otpField;
		this.entry = new CollectionItem<T>(() => ({ metadata: null }), {
			collection: deps.otpField.slots,
		});
	}
}
