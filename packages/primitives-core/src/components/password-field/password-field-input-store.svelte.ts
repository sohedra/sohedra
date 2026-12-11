import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { FieldControlStore } from "../field/index.js";
import type {
	PasswordFieldInputState,
	PasswordFieldInputStoreProps,
	PasswordFieldInputRootView,
	PasswordFieldInputStoreDeps,
} from "./password-field-types.js";

/**
 * A password input: a text control in the Root's field, its type and autofill hint as the
 * visibility changes, and a password type until its input is attached.
 */
export class PasswordFieldInputStore<
	T extends PlatformTypes = PlatformTypes,
	Hint extends string = string,
> {
	// 1. Inputs
	readonly #props: () => PasswordFieldInputStoreProps<T, Hint>;
	readonly #root: PasswordFieldInputRootView;

	// 2. Owned objects
	/** The text control: value, field link, id and disabled, from the Root. */
	readonly control: FieldControlStore<T>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/**
	 * Whether an input is attached. Until then the input is a password even while revealed, so
	 * the browser classifies it as one and the server renders it masked.
	 */
	#attached = $state(false);
	/** Whether the input shows the password as plain text. */
	readonly #showsText: boolean = $derived.by(() => this.#root.revealed && this.#attached);
	/** The input's type: `text` while it shows the password, else `password`. */
	readonly type: "password" | "text" = $derived.by(() => (this.#showsText ? "text" : "password"));
	/**
	 * The autofill hint: `off` while the password shows as text, which keeps it out of autofill
	 * history; else the `autoComplete` prop, `current-password` by default.
	 */
	readonly autoComplete: Hint | "off" | "current-password" = $derived.by(() =>
		this.#showsText ? "off" : (this.#props().autoComplete ?? "current-password"),
	);
	/** PasswordField.Input's state. */
	readonly state: PasswordFieldInputState = $derived.by(() => ({
		...this.control.state,
		revealed: this.#root.revealed,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(
		props: () => PasswordFieldInputStoreProps<T, Hint>,
		deps: PasswordFieldInputStoreDeps<T>,
	) {
		this.#props = props;
		const root = deps.root;
		this.#root = root;
		this.control = new FieldControlStore<T>(
			() => ({
				defaultValue: props().defaultValue,
				onValueChange: props().onValueChange,
				disabled: root.disabled,
				name: props().name,
				id: props().id ?? root.fallbackInputId,
				// An input event whose text is the current value is no change (no `onValueChange`).
				echoesWrites: true,
			}),
			{
				value: deps.value,
				field: deps.field,
				fieldset: deps.fieldset,
				labelable: deps.labelable,
				flush: deps.flush,
			},
		);
	}

	// 4. Intents
	/** An input is attached: from now on it follows the visibility. */
	attached = (): void => {
		this.#attached = true;
	};

	// 5. Lifetime
	/** The text control. Called once by PasswordField.Input. */
	connect(): void {
		this.control.connect();
	}
}
