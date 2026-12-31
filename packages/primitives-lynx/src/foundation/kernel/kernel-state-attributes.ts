import type { StateAttributesMapping } from "./kernel-types.js";

/**
 * Turns state into classes, Lynx's styling hooks: `true` → `ui-key`, other truthy values →
 * `ui-key-value`, falsy → none. A mapping entry replaces the default for its key. Lynx matches
 * classes and never attribute selectors, so these stand for the web's `data-*` attributes.
 */
export function getStateClasses<State extends object>(
	state: State,
	mapping?: StateAttributesMapping<State>,
): string {
	let classes = "";
	for (const key in state) {
		const value = state[key];
		const mapped = mapping?.[key];
		let name: string | null = null;
		if (mapped) {
			name = mapped(value);
		} else if (value === true) {
			name = `ui-${key.toLowerCase()}`;
		} else if (value) {
			name = `ui-${key.toLowerCase()}-${String(value)}`;
		}
		if (name) {
			classes = classes === "" ? name : `${classes} ${name}`;
		}
	}
	return classes;
}
