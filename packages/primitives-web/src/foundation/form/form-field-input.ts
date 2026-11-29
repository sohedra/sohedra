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
 * `render` snippet's `<div>`) registers nothing, and neither does an input with no owner.
 */
export function attachFieldInput(
	field: FieldRootView<WebTypes>,
	owner: FieldControlLink<WebTypes> | (() => FieldControlLink<WebTypes> | null),
	registration?: () => InputRegistration<WebTypes> | undefined,
): Attachment<HTMLElement> {
	return (element) => {
		const link = typeof owner === "function" ? owner() : owner;
		return link !== null && "validity" in element && "willValidate" in element
			? field.registerInput(link, element, registration?.())
			: undefined;
	};
}
