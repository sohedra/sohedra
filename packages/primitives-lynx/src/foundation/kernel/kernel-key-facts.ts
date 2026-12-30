import type { KeyFacts } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

/** A key Lynx sent, as core reads one: Lynx names keys as the web does. */
export function keyFactsOf({ key, shiftKey, ctrlKey, altKey, metaKey }: LynxKeyEvent): KeyFacts {
	return { key, shiftKey, ctrlKey, altKey, metaKey, composing: false };
}
