// The text direction a DirectionProvider sets for the parts inside it. Core never reads a context;
// a direction-aware part reads this one and passes the direction to its store.

import { defineContext, type TextDirection } from "@sohedra/primitives-core/foundation/kernel";

export type { TextDirection };

/** Holds the text direction a DirectionProvider sets for its descendants. */
export class DirectionSetting {
	#get: () => TextDirection;

	constructor(get: () => TextDirection) {
		this.#get = get;
	}

	/** The text direction. */
	get direction(): TextDirection {
		return this.#get();
	}
}

/** The text direction a part sits in: a DirectionProvider sets its store. `ltr` outside one. */
export const DirectionContext = defineContext<DirectionSetting>("DirectionProvider", {
	fallback: /* @__PURE__ */ new DirectionSetting(() => "ltr"),
});

/** The text direction `useDirection` reads: `current` follows the nearest DirectionProvider. */
export interface DirectionValue {
	/** The reading direction of the text, `'ltr'` outside any DirectionProvider. */
	readonly current: TextDirection;
}

/**
 * The text direction the nearest DirectionProvider sets, `'ltr'` outside any. Call it while a
 * component initializes; `current` follows the provider's `direction`.
 */
export function useDirection(): DirectionValue {
	const store = DirectionContext.current();
	return {
		get current() {
			return store.direction;
		},
	};
}
