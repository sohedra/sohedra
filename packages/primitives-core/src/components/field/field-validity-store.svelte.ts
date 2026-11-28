import {
	type FieldRootView,
	type FieldValidityData,
	getCombinedFieldValidityData,
} from "../../foundation/form/index.js";
import type { Platform, PlatformTypes } from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type { FieldValidityState } from "./field-types.js";

/** What a Field.Validity is given once, when it is built. */
export interface FieldValidityStoreDeps<T extends PlatformTypes> {
	/** The field whose validity it shows. */
	readonly field: FieldRootView<T>;
	/** The platform: its scheduler times the presence. */
	readonly platform: Platform<T>;
}

/**
 * What a Field.Validity hands its children: the field's validity combined with its external
 * invalid state, and a transition status that follows whether the field is invalid.
 */
export class FieldValidityStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #field: FieldRootView<T>;

	// 2. Owned objects
	/** Where the transition of the invalid state is. */
	readonly presence: Presence;

	// 3. Public state. `$derived.by` because `#field` is assigned in the constructor.
	readonly #combined: FieldValidityData = $derived.by(() =>
		getCombinedFieldValidityData(this.#field.validityData, this.#field.invalid),
	);

	/** Whether the field is invalid, counting the `invalid` prop and form errors. */
	readonly invalid: boolean = $derived(this.#combined.state.valid === false);

	/** What Field.Validity's children receive. */
	readonly state: FieldValidityState = $derived.by(() => ({
		...this.#combined,
		validity: this.#combined.state,
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. */
	constructor(deps: FieldValidityStoreDeps<T>) {
		this.#field = deps.field;
		this.presence = new Presence(() => ({ open: this.invalid }), {
			scheduler: deps.platform.scheduler,
		});
	}

	// 5. Lifetime
	/** The presence. Called once by Field.Validity. */
	connect(): void {
		this.presence.connect();
	}
}
