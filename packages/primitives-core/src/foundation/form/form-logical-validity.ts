import type {
	InputRegistration,
	NativeValidity,
	RegisteredInputs,
	ValiditySource,
} from "./form-types.js";
import { DEFAULT_VALIDITY_STATE } from "./form-validity.js";

/**
 * The validity of a field on a platform without native constraints, read from what its control
 * registers: `required`, and the message of the field's own `validate`. The rules are the web's:
 * a disabled input takes no part, and the first invalid one represents the field, else the first.
 * No message is made up for a missing value, since only the app has words for one.
 */
export function createLogicalValiditySource(inputs: () => RegisteredInputs): ValiditySource {
	// The input the field's own message is on.
	let owned: { readonly input: object; readonly message: string } | null = null;

	const messageOf = (input: object) => (owned?.input === input ? owned.message : "");

	function findRepresentative(): readonly [object, InputRegistration] | null {
		let first: readonly [object, InputRegistration] | null = null;
		for (const entry of inputs()) {
			const [input, { disabled, missing }] = entry;
			if (disabled) {
				continue;
			}
			if (missing || messageOf(input) !== "") {
				return entry;
			}
			first ??= entry;
		}
		return first;
	}

	return {
		read(): NativeValidity | null {
			const found = findRepresentative();
			if (!found) {
				return null;
			}
			const [input, { missing = false }] = found;
			const message = messageOf(input);
			const customError = message !== "";
			return {
				state: {
					...DEFAULT_VALIDITY_STATE,
					valueMissing: missing,
					customError,
					valid: !missing && !customError,
				},
				message,
				willValidate: true,
			};
		},
		setCustomError(message) {
			const found = findRepresentative();
			owned = found && { input: found[0], message };
		},
		clearCustomError() {
			owned = null;
		},
		representative: () => findRepresentative()?.[0] ?? null,
		isSubmittable(input) {
			for (const [registered, { disabled, checked }] of inputs()) {
				if (registered === input) {
					return !disabled && checked !== false;
				}
			}
			return false;
		},
	};
}
