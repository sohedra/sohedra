import type { Bound } from "./kernel-types.js";

/**
 * The pair for a `$bindable` prop, made in the part that owns it:
 * `bound(() => checked, (next) => (checked = next))`. `Controllable` takes it as its source.
 */
export function bound<T>(get: () => T, set: (next: T) => void): Bound<T> {
	return {
		get value() {
			return get();
		},
		set value(next) {
			set(next);
		},
	};
}
