// The field a field-aware control sees when Combobox.Input's `render` snippet renders one (an
// Input): the combobox stays the field's control, so the nested control never registers.
import type { FieldRootView } from "@sohedra/primitives-core/foundation/form";

import { NULL_WEB_FIELD } from "../../foundation/form/index.js";
import type { WebTypes } from "../../foundation/kernel/index.js";

const registerNothing = () => () => {};

/**
 * The field the Input's rendered control sees. Inside the popup it sees none, as a field control
 * there isn't the field's. Outside it sees the combobox's field without registering with it: the
 * field's value and state stay the combobox's, which the Input's own props carry.
 */
export function renderedControlField(
	field: FieldRootView<WebTypes>,
	insidePositioner: boolean,
): FieldRootView<WebTypes> {
	if (insidePositioner) {
		return NULL_WEB_FIELD;
	}
	if (field.isNull) {
		return field;
	}
	return new Proxy(field, {
		get(target, key) {
			if (key === "registerControl" || key === "registerInput") {
				return registerNothing;
			}
			const value: unknown = Reflect.get(target, key, target);
			return typeof value === "function" ? value.bind(target) : value;
		},
	});
}
