import type {
	FieldControlLink,
	FieldRootView,
	InputRegistration,
} from "@sohedra/primitives-core/foundation/form";
import type { Attachment } from "svelte/attachments";

import type { WebTypes } from "../kernel/index.js";

/**
 * Registers a native input of the control `owner` (its field link) with the field, for its native
 * validity, with what it stands for in a group. An element without constraint validation (a
 * `render` snippet's `<div>`) registers nothing.
 */
export function attachFieldInput(
	field: FieldRootView<WebTypes>,
	owner: FieldControlLink<WebTypes>,
	registration?: () => InputRegistration<WebTypes>,
): Attachment<HTMLElement> {
	return (element) =>
		"validity" in element && "willValidate" in element
			? field.registerInput(owner, element, registration?.())
			: undefined;
}
