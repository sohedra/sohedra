// A checked control's place in its form: Switch, Checkbox and Radio each own one, for the field
// link, the labelable control's id and the control's labels; each keeps its own semantics.

import type { PlatformTypes } from "../kernel/index.js";
import { LabelableControlId } from "./form-control-id.svelte.js";
import { ControlLabels } from "./form-control-labels.svelte.js";
import { FieldControlLink } from "./form-control-link.svelte.js";
import type { FieldRootView, LabelableView } from "./form-types.js";

/** The props a checked control's root documents for its labels and id. */
export interface CheckedControlOwnProps {
	/** The `id` prop: the labelable control's id, unless its labelable gives one. */
	readonly id?: string | undefined;
	/** Whether the visible element is a native button, and so the labelable control itself. */
	readonly nativeButton?: boolean | undefined;
	/** The ids of the elements the user names the control with (web: `aria-labelledby`). */
	readonly labelledBy?: string | null | undefined;
	/** The user's own label text (web: `aria-label`). A non-blank one wins over associated labels. */
	readonly label?: string | null | undefined;
}

/** What the block reads of its control, live. */
export interface CheckedControlProps extends CheckedControlOwnProps {
	/** Whether the control is checked: its field's value, and whether it is filled. */
	readonly checked: boolean;
	/** Whether the control is disabled. */
	readonly disabled: boolean;
	/** The control's own name, which its field reads when it has none. */
	readonly name: string | undefined;
	/**
	 * Whether the control registers its id with its labelable.
	 * @default true
	 */
	readonly ownsControlId?: boolean | undefined;
}

/** What the block is given once. */
export interface CheckedControlDeps<T extends PlatformTypes> {
	/** The field the control is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The labelable the control is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The hidden input's id when neither the `id` prop nor the labelable gives one. */
	readonly inputId?: string | undefined;
	/** Whether the control itself is its field's control (in a group, the group is). */
	readonly linksField: boolean;
}

/** A checked control's field link, labelable control id and labels. */
export class CheckedControl<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #linksField: boolean;

	// 2. Owned objects
	/** The control as its field sees it: value, name, filled, disabled. */
	readonly link: FieldControlLink<T>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The labelable control's id in its labelable. */
	readonly controlId: LabelableControlId;
	/** The control's `aria-labelledby`. */
	readonly labels: ControlLabels;

	constructor(props: () => CheckedControlProps, deps: CheckedControlDeps<T>) {
		this.#linksField = deps.linksField;
		this.link = new FieldControlLink(
			() => {
				const { checked, name, disabled } = props();
				return { value: checked, name, filled: checked, disabled };
			},
			{ field: deps.field },
		);
		const labelable = deps.labelable;
		this.labelable = labelable;
		this.controlId = new LabelableControlId(
			() => ({ id: props().id, enabled: props().ownsControlId }),
			{ labelable, defaultId: deps.inputId ?? "" },
		);
		this.labels = new ControlLabels(() => {
			const { labelledBy, label, nativeButton } = props();
			return {
				explicit: labelledBy ?? undefined,
				labelId: labelable.labelId,
				label: label ?? undefined,
				enableFallback: !nativeButton,
				sourceId: nativeButton ? undefined : this.controlId.value,
			};
		});
	}

	// 5. Lifetime
	/** The field link, when the control is its field's control, and the control's id. */
	connect(): void {
		if (this.#linksField) {
			this.link.connect();
		}
		this.controlId.connect();
	}
}
