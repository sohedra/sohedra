import type { FieldRootState } from "../../src/index.js";

/** The words an app shows for a field's state, as `-` when there is nothing to say. */
export function stateWords(state: FieldRootState): string {
	const words = [
		state.disabled && "disabled",
		state.focused && "focused",
		state.touched && "touched",
		state.dirty && "dirty",
		state.filled && "filled",
		state.valid === null ? false : state.valid ? "valid" : "invalid",
	];
	return words.filter(Boolean).join(" ") || "-";
}
