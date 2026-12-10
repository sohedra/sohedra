import type { PlatformEvent, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { PasswordFieldToggleState } from "./password-field-types.js";

/** The PasswordField.Toggle props the store reads. */
export interface PasswordFieldToggleStoreProps {
	/** Whether the toggle ignores user interaction, while the input stays enabled. */
	readonly disabled: boolean | undefined;
}

/** A password field, as its toggle reads and drives it. */
export interface PasswordFieldToggleRootPort<T extends PlatformTypes> {
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the password is revealed as plain text. */
	readonly revealed: boolean;
	/** Flips the visibility; `false` when canceled or declined. */
	toggle(event: PlatformEvent<T, typeof REASONS.none>, trigger: T["element"]): boolean;
}

/** What a toggle is given once, when it is built. */
export interface PasswordFieldToggleStoreDeps<T extends PlatformTypes> {
	/** The password field the toggle is in. */
	readonly root: PasswordFieldToggleRootPort<T>;
}

/** A password field's visibility toggle: its state, and a press that flips the visibility. */
export class PasswordFieldToggleStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PasswordFieldToggleStoreProps;
	readonly #root: PasswordFieldToggleRootPort<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the toggle ignores user interaction: its own prop, or the Root's. */
	readonly disabled: boolean = $derived.by(
		() => this.#root.disabled || (this.#props().disabled ?? false),
	);
	/** PasswordField.Toggle's state. */
	readonly state: PasswordFieldToggleState = $derived.by(() => ({
		revealed: this.#root.revealed,
		disabled: this.disabled,
	}));

	/** Pure: reads no context. */
	constructor(props: () => PasswordFieldToggleStoreProps, deps: PasswordFieldToggleStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
	}

	// 4. Intents
	/** The toggle was pressed: flips the visibility. `false` while disabled, canceled or declined. */
	press = (event: PlatformEvent<T, typeof REASONS.none>, trigger: T["element"]): boolean => {
		if (this.disabled) {
			return false;
		}
		return this.#root.toggle(event, trigger);
	};
}
