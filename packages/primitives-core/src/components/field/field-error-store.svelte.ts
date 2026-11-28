import type { FieldRootView, ValidityFlag } from "../../foundation/form/index.js";
import { type Platform, type PlatformTypes, watch } from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import { getFormError, isFormError } from "./field-rules.js";
import type { FieldErrorMessage, FieldErrorState } from "./field-types.js";

/** The Field.Error props the store reads. */
export interface FieldErrorStoreProps {
	/** When the error shows: always (`true`), for one validity flag, or whenever invalid. */
	readonly match: boolean | ValidityFlag | undefined;
}

/** What an error is given once, when it is built. */
export interface FieldErrorStoreDeps<T extends PlatformTypes> {
	/** The field the error belongs to. */
	readonly field: FieldRootView<T>;
	/** The platform: its scheduler times the presence. */
	readonly platform: Platform<T>;
}

/**
 * Whether a Field.Error shows, what it says, and its presence. While it animates out it keeps the
 * last message it rendered.
 */
export class FieldErrorStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => FieldErrorStoreProps;
	readonly #field: FieldRootView<T>;

	// 2. Owned objects
	/** Whether the error is mounted, and where its enter or exit transition is. */
	readonly presence: Presence;
	// The message of the last update that rendered the error; written only by the commit in
	// `connect()`.
	#lastRendered: FieldErrorMessage = $state.raw(null);

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	readonly #formError = $derived.by(() => getFormError(this.#field.form.errors, this.#field.name));
	readonly #hasFormError = $derived.by(() => isFormError(this.#formError));
	readonly #specificMatch = $derived.by(() => {
		const match = this.#props().match;
		return typeof match === "string" ? match : undefined;
	});
	readonly #error: FieldErrorMessage = $derived.by(() => {
		if (!this.#specificMatch && this.#hasFormError) {
			return this.#formError;
		}
		if (this.#field.validityData.errors.length > 1) {
			return this.#field.validityData.errors;
		}
		return this.#field.validityData.error;
	});

	/** Whether the error is shown (it may still be mounted while animating out). */
	readonly rendered: boolean = $derived.by(() => {
		if (this.#props().match === true) {
			return true;
		}
		if (this.#field.state.disabled) {
			return false;
		}
		if (this.#specificMatch) {
			return Boolean(this.#field.validityData.state[this.#specificMatch]);
		}
		return this.#hasFormError || this.#field.validityData.state.valid === false;
	});

	/** The message to show: the current one while rendered, the last rendered one after. */
	readonly message: FieldErrorMessage = $derived(this.rendered ? this.#error : this.#lastRendered);

	/** Field.Error's state. */
	readonly state: FieldErrorState = $derived.by(() => ({
		...this.#field.state,
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. */
	constructor(props: () => FieldErrorStoreProps, deps: FieldErrorStoreDeps<T>) {
		this.#props = props;
		this.#field = deps.field;
		this.presence = new Presence(() => ({ open: this.rendered }), {
			scheduler: deps.platform.scheduler,
		});
	}

	// 5. Lifetime
	/** The presence, and the commit of the rendered message. Called once by Field.Error. */
	connect(): void {
		this.presence.connect();
		// The message shown while rendered is kept for the exit animation.
		watch.pre([() => this.rendered, () => this.#error], ([rendered, error]) => {
			if (rendered) {
				this.#lastRendered = error;
			}
		});
	}
}
