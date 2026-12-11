// A checked control's place in its form: Switch, Checkbox and Radio each own one, for the field
// link, the labelable control's id and the control's labels; each keeps its own semantics.

import type { PlatformTypes } from "../kernel/index.js";
import { LabelableControlId } from "./form-control-id.svelte.js";
import { ControlLabels } from "./form-control-labels.svelte.js";
import { FieldControlLink } from "./form-control-link.svelte.js";
import type { LabelableView, CheckedControlProps, CheckedControlDeps } from "./form-types.js";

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
