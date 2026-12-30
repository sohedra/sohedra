import { LabelableControlId } from "../../foundation/form/index.js";
import type {} from "../../foundation/kernel/index.js";
import type {
	ComboboxTriggerState,
	ComboboxTriggerStoreProps,
	ComboboxTriggerComboboxView,
	ComboboxTriggerStoreDeps,
} from "./combobox-types.js";

/**
 * A combobox trigger's id, its place in its labelable while the input is inside the popup (the
 * trigger is then the labelled control), and its state.
 */
export class ComboboxTriggerStore {
	// 1. Inputs
	readonly #props: () => ComboboxTriggerStoreProps;
	readonly #combobox: ComboboxTriggerComboboxView;

	// 2. Owned objects
	/** The trigger's own `id` in its labelable, while it is the labelled control. */
	readonly controlId: LabelableControlId;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the trigger ignores user interaction: its own prop, or its combobox's. */
	readonly disabled: boolean = $derived.by(() => this.#combobox.disabled || this.#props().disabled);
	/** The trigger's id: its prop, else the combobox's while the input is inside the popup. */
	readonly id: string | undefined = $derived.by(() =>
		this.#combobox.inputInsidePopup
			? (this.#props().id ?? this.#combobox.id)
			: (this.#props().id ?? undefined),
	);
	/** The Trigger part's state. */
	readonly state: ComboboxTriggerState = $derived.by(() => {
		const combobox = this.#combobox;
		return {
			...combobox.fieldState,
			open: combobox.open,
			disabled: this.disabled,
			readOnly: combobox.readOnly,
			required: combobox.required,
			popupSide: combobox.popupSide,
			listEmpty: combobox.listEmpty,
			placeholder: combobox.mode !== "none" && !combobox.hasSelectedValue,
		};
	});

	/** Pure: reads no context. */
	constructor(props: () => ComboboxTriggerStoreProps, deps: ComboboxTriggerStoreDeps) {
		this.#props = props;
		this.#combobox = deps.combobox;
		const combobox = deps.combobox;
		this.controlId = new LabelableControlId(
			() => ({ id: props().id, enabled: combobox.inputInsidePopup }),
			{ labelable: combobox.labelable, defaultId: deps.defaultId },
		);
	}

	// 5. Lifetime
	/** Registers the trigger's id with its labelable. Called once by Combobox.Trigger. */
	connect(): void {
		this.controlId.connect();
	}
}
