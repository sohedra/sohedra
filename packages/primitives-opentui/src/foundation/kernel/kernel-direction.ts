// The text direction a DirectionProvider sets for the parts inside it. Core never reads a context;
// a direction-aware part reads this one and passes the direction to its store.

import {
	defineContext,
	type Orientation,
	type TextDirection,
} from "@sohedra/primitives-core/foundation/kernel";

import type { DirectionValue } from "./kernel-types.js";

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

/**
 * How a box lays out items along `orientation`. OpenTUI lays a row out left to right only, so one
 * that reads the other way is reversed.
 */
export function flexDirectionOf(
	orientation: Orientation,
	rtl: boolean,
): "column" | "row" | "row-reverse" {
	if (orientation === "vertical") return "column";
	return rtl ? "row-reverse" : "row";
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
