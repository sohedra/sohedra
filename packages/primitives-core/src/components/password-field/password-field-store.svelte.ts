import type { FieldRootView, FieldsetView, LabelableView } from "../../foundation/form/index.js";
import {
	type Bound,
	type ChangeEventDetails,
	ClaimedValue,
	Controllable,
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import { nextRevealed } from "./password-field-rules.js";
import type {
	PasswordFieldRootChangeEventDetails,
	PasswordFieldRootChangeEventReason,
	PasswordFieldRootState,
} from "./password-field-types.js";

/** The PasswordField.Root props the store reads. The `revealed` binding is one of the deps. */
export interface PasswordFieldStoreProps<T extends PlatformTypes> {
	/** Whether the password is initially revealed as plain text. */
	readonly defaultRevealed: boolean | undefined;
	/**
	 * Called with a requested visibility, before it is written: the toggle's, a form submit's or a
	 * form reset's.
	 */
	readonly onRevealedChange:
		| ((revealed: boolean, details: PasswordFieldRootChangeEventDetails<T>) => void)
		| undefined;
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean | undefined;
	/** The `id` prop: the input's id, unless its Field or the Input gives one. */
	readonly id: string | undefined;
}

/** What a password field is given once, when it is built. */
export interface PasswordFieldStoreDeps<T extends PlatformTypes> {
	/** The `revealed` binding. */
	readonly revealed: Bound<boolean | undefined>;
	/** The field the password field is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around it: disabling it disables the field. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the input is in. `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The input's id outside a Field when the `id` prop gives none. */
	readonly defaultId: string;
}

/**
 * A password field's visibility and the input's id. The toggle flips the visibility, a submit of
 * the input's form hides it and a reset restores the visibility the field started with.
 */
export class PasswordFieldStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PasswordFieldStoreProps<T>;
	readonly #defaultId: string;
	readonly #field: FieldRootView<T>;
	readonly #fieldset: FieldsetView;
	readonly #labelable: LabelableView;

	// 2. Owned objects
	/** The visibility: the `revealed` binding when the app holds it, else the store's own. */
	readonly #revealed: Controllable<boolean>;
	/**
	 * The id the input renders with: a `render` snippet may set its own. Until the first effects
	 * run, the id the input is assumed to render with: the Field's, else the fallback.
	 */
	readonly renderedInputId: ClaimedValue<string>;
	/** Whether the binding had a value when the field was built: the app holds the visibility. */
	readonly #heldByApp: boolean;
	/** The visibility the field started with, which a form reset restores. */
	readonly #initialRevealed: boolean;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the input and the toggle ignore user interaction: the prop, the Field or the Fieldset. */
	readonly disabled: boolean = $derived.by(
		() => this.#field.disabled || this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** The id the input falls back to: the `id` prop, or a generated one outside a Field. */
	readonly fallbackInputId: string | undefined = $derived.by(
		() => this.#props().id ?? (this.#labelable.isNull ? this.#defaultId : undefined),
	);
	/** The id the input renders with while it is in the document, which the toggle names. */
	get inputId(): string | undefined {
		return this.renderedInputId.current || undefined;
	}
	/** PasswordField.Root's state, which Group renders too. */
	readonly state: PasswordFieldRootState = $derived.by(() => ({
		...this.#field.state,
		disabled: this.disabled,
		revealed: this.revealed,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => PasswordFieldStoreProps<T>, deps: PasswordFieldStoreDeps<T>) {
		this.#props = props;
		this.#defaultId = deps.defaultId;
		this.#field = deps.field;
		this.#fieldset = deps.fieldset;
		this.#labelable = deps.labelable;
		// Read before the Controllable, which writes the default into an unset binding.
		this.#heldByApp = deps.revealed.value !== undefined;
		this.#revealed = new Controllable<boolean>({
			source: deps.revealed,
			default: () => this.#props().defaultRevealed ?? false,
			name: "PasswordField",
			state: "revealed",
		});
		this.#initialRevealed = this.#revealed.current;
		this.renderedInputId = new ClaimedValue<string>({
			reserved: this.#labelable.controlId ?? this.fallbackInputId ?? "",
			expected: () => true,
		});
	}

	/** Whether the password is currently revealed as plain text. */
	get revealed(): boolean {
		return this.#revealed.current;
	}

	// 4. Intents
	/** The toggle was pressed: flips the visibility. `false` when canceled or declined. */
	toggle = (event: PlatformEvent<T, typeof REASONS.none>, trigger: T["element"]): boolean =>
		this.#request(createChangeEventDetails(REASONS.none, event, trigger));

	/** The input's form submits: hides the password. `false` when canceled or declined. */
	formSubmit = (event: PlatformEvent<T, typeof REASONS.formSubmit>): boolean =>
		this.#request(createChangeEventDetails(REASONS.formSubmit, event));

	/**
	 * The input's form resets: restores the visibility the field started with. `false` when
	 * canceled or declined.
	 */
	formReset = (event: PlatformEvent<T, typeof REASONS.formReset>): boolean =>
		this.#request(createChangeEventDetails(REASONS.formReset, event));

	/**
	 * Asks for the visibility the change leads to. A change to the current visibility is reported
	 * only for a submit or a reset while the app holds the visibility, since it may not have
	 * applied an earlier change yet.
	 */
	#request(details: ChangeEventDetails<PasswordFieldRootChangeEventReason, {}, T>): boolean {
		const current = this.#revealed.current;
		const next = nextRevealed(details.reason, current, this.#initialRevealed);
		if (next === current && !(this.#heldByApp && details.reason !== REASONS.none)) {
			return false;
		}
		return this.#revealed.set(next, details, this.#props().onRevealedChange);
	}

	// 5. Lifetime
	/** The input's rendered id and the default's warning. Called once by PasswordField.Root. */
	connect(): void {
		this.renderedInputId.connect();
		this.#revealed.connect();
	}
}
