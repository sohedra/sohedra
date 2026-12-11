import type { PlatformEvent, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type {
	PasswordFieldToggleState,
	PasswordFieldToggleStoreProps,
	PasswordFieldToggleRootView,
	PasswordFieldToggleStoreDeps,
} from "./password-field-types.js";

/** A password field's visibility toggle: its state, and a press that flips the visibility. */
export class PasswordFieldToggleStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PasswordFieldToggleStoreProps;
	readonly #root: PasswordFieldToggleRootView<T>;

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
