import { untrack } from "svelte";

import { FieldControlLink, type FieldRootView } from "../../foundation/form/index.js";
import {
	createChangeEventDetails,
	type FormService,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import {
	isSelectedValueDirty,
	matchItemText,
	stringifyAsValue,
} from "../../foundation/list/index.js";
import type {
	ComboboxFormProps,
	ComboboxFormComboboxView,
	ComboboxFormDeps,
} from "./combobox-types.js";

/**
 * How a combobox takes part in a form: the name and values its hidden inputs submit (an
 * autocomplete's input submits its own text once hydrated), a text set from outside (autofill),
 * and submitting the form an item press asks for.
 */
export class ComboboxForm<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ComboboxFormProps;
	readonly #combobox: ComboboxFormComboboxView<T>;
	readonly #field: FieldRootView<T>;
	readonly #form: FormService<T>;

	// 2. Owned objects
	/** The value as its field sees it: the selection, or an autocomplete's input text. */
	readonly link: FieldControlLink<T>;
	#hydrated = $state(false);

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The id of the form the inputs belong to. */
	readonly formId: string | undefined = $derived.by(() => this.#props().form);
	/** The submitted name: the Field's, else the combobox's own. */
	readonly name: string | undefined = $derived.by(() => this.#field.name ?? this.#props().name);
	/** The value the field validates: the selection, or an autocomplete's input text. */
	readonly fieldValue: unknown = $derived.by(() =>
		this.#combobox.mode === "none" ? this.#combobox.inputValue : this.#combobox.value,
	);
	/** Whether the input element submits the value (Autocomplete), not the hidden input. */
	readonly inputOwnsFormValue: boolean = $derived.by(() => {
		const combobox = this.#combobox;
		return (
			combobox.mode === "none" && (!this.#hydrated || combobox.inline || !combobox.inputInsidePopup)
		);
	});
	/** The hidden input's value: the serialized value; empty in multiple mode. */
	readonly serializedValue: string = $derived.by(() => {
		const value = this.fieldValue;
		return Array.isArray(value) ? "" : stringifyAsValue(value, this.#combobox.itemToStringValue);
	});
	/** The serialized values a named multiple combobox submits, one hidden input each. */
	readonly serializedValues: readonly string[] = $derived.by(() =>
		this.#combobox.mode === "multiple" && this.name ? this.#combobox.serializedSelection : [],
	);
	/** The name the hidden inputs submit: each value's in multiple mode, else the single input's. */
	readonly hiddenInputsName: string | undefined = $derived.by(() =>
		this.#combobox.mode === "multiple" ? this.name : this.hiddenInputName,
	);
	/** The hidden input's name: none in multiple mode or while the input submits the value. */
	readonly hiddenInputName: string | undefined = $derived.by(() =>
		this.#combobox.mode === "multiple" || this.inputOwnsFormValue ? undefined : this.name,
	);

	/** Pure: reads no context. */
	constructor(props: () => ComboboxFormProps, deps: ComboboxFormDeps<T>) {
		this.#props = props;
		this.#combobox = deps.combobox;
		this.#field = deps.field;
		this.#form = deps.form;
		const combobox = deps.combobox;
		this.link =
			combobox.mode === "none"
				? new FieldControlLink<T>(
						() => ({
							value: combobox.inputValue,
							name: props().name,
							filled: combobox.inputText !== "",
							disabled: combobox.disabled,
							getElement: () => combobox.focusElement,
							getFormValue: () => untrack(() => combobox.inputValue),
							sameValue: (a, b) => !isSelectedValueDirty(a, b, combobox.isItemEqualToValue),
						}),
						{ field: deps.field },
					)
				: deps.selectionLink;
	}

	/** The hidden input's id: only an unnamed one's, so a native label can find it. */
	get hiddenInputId(): string | undefined {
		return this.hiddenInputName == null ? `${this.#combobox.id}-hidden-input` : undefined;
	}

	// 4. Intents
	/**
	 * A text was set on the hidden input from outside (autofill, a script): an autocomplete takes
	 * it as its input value; a single combobox selects the item whose serialized value or label it
	 * names, else whose rendered label (`labelAt`) does. Returns `false` when the input must show
	 * the combobox's value again.
	 */
	inputText = (
		text: string,
		labelAt: (index: number) => string | null | undefined,
		event: PlatformEvent<T, typeof REASONS.none>,
	): boolean =>
		untrack(() => {
			const combobox = this.#combobox;
			if (text === this.serializedValue) {
				return true;
			}
			if (!combobox.interactive || combobox.mode === "multiple") {
				return false;
			}
			const details = createChangeEventDetails(REASONS.none, event);
			if (combobox.mode === "none") {
				if (this.inputOwnsFormValue) {
					return false;
				}
				combobox.setInputValue(text, details);
				return true;
			}
			const values = combobox.values;
			const match = matchItemText(text, values, {
				itemToStringValue: combobox.itemToStringValue,
				itemToStringLabel: combobox.itemToStringLabel,
				labelAt,
			});
			const value = match === -1 ? undefined : values[match];
			return value != null && combobox.setSelectedValue(value, details);
		});

	/** An item press asks for the owning form to submit. */
	submit = (): void => {
		const element = untrack(() => this.#combobox.formElement);
		if (element) {
			this.#form.requestSubmit(element);
		}
	};

	// 5. Lifetime
	/** Notes hydration: the hidden input then yields the form value to an outside input. */
	connect(): void {
		if (this.#combobox.mode === "none") {
			this.link.connect();
		}
		// The hidden input yields the form value to an outside input only once hydrated.
		$effect(() => {
			this.#hydrated = true;
		});
	}
}
