import type { FieldRootView, LabelableView } from "@sohedra/primitives-core/foundation/form";

import type { Props, WebTypes } from "../kernel/index.js";

/**
 * The end of a field control's merge chain: `aria-describedby` with the field's description and
 * error ids after the user's own, and `aria-invalid` while the field is invalid and neither it nor
 * the control is disabled, unless the control doesn't report it.
 */
export function fieldValidationProps(
	field: FieldRootView<WebTypes>,
	labelable: LabelableView,
	control: { readonly disabled: boolean; readonly reportsInvalid?: boolean | undefined },
): (props: Props) => Props {
	return (props) => {
		const own = props["aria-describedby"];
		const next: Props = {
			...props,
			"aria-describedby": labelable.describedBy(typeof own === "string" ? own : undefined),
		};
		if (
			field.state.valid === false &&
			!field.state.disabled &&
			!control.disabled &&
			control.reportsInvalid !== false
		) {
			next["aria-invalid"] = true;
		}
		return next;
	};
}
