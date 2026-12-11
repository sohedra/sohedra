import { createContext } from "svelte";

import type { DefinedContext, DefaultedContext, DefinedContextOptions } from "./kernel-types.js";

// The parts every popup family has, which a family-wide context names without its component.
const FAMILY_PARTS: readonly string[] = ["Root", "Portal", "Positioner"];

/**
 * The error of a part rendered outside the part it must be placed within. `provider` is a public
 * name (`Dialog.Root`, `Menubar`), or a family-wide part's name inside the reader's component
 * (`Root`); `alternative` ends the sentence for a part with another way in (`given a handle`).
 */
export function missingProviderMessage(
	part: string,
	provider: string,
	alternative?: string,
): string {
	const within = FAMILY_PARTS.includes(provider) ? `${part.split(".")[0]}.${provider}` : provider;
	return `Sohedra: <${part}> must be placed within <${within}>${alternative ? ` or ${alternative}` : ""}.`;
}

/**
 * A typed context that `provider` sets; read outside one, it throws in every build, naming the
 * part and its provider. It holds a store, a `…View` of one or a plain id, never an object made for
 * it. Free of side effects, so a bundler drops a context nothing reads.
 */
export function defineContext<T>(provider: string): DefinedContext<T>;
/** A typed context with a `fallback`, which `current()` gives outside a provider. */
export function defineContext<T, F = T>(
	provider: string,
	options: DefinedContextOptions<F>,
): DefaultedContext<T, F>;
/** Both forms: `get` throws outside a provider; `getOr` or `current()` doesn't. */
/*#__NO_SIDE_EFFECTS__*/
export function defineContext<T, F = T>(
	provider: string,
	options?: DefinedContextOptions<F>,
): DefinedContext<T> | DefaultedContext<T, F> {
	const [get, set, has] = createContext<T>();
	const required = (part: string): T => {
		if (!has()) {
			throw new Error(missingProviderMessage(part, provider));
		}
		return get();
	};
	if (options) {
		const { fallback } = options;
		return { get: required, current: () => (has() ? get() : fallback), set };
	}
	return { get: required, getOr: (fallback) => (has() ? get() : fallback), set };
}
