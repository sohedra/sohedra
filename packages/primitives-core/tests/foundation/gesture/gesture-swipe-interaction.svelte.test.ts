// SwipeInteraction: the state of one swipe gesture the parts read, and its reset.
import { describe, expect, it } from "vitest";

import { SwipeInteraction } from "../../../src/foundation/gesture/index.js";

describe("SwipeInteraction", () => {
	it("keeps the dismiss direction after a dismissing release and clears it after a snap back", () => {
		const swipe = new SwipeInteraction();
		swipe.start();
		swipe.directionChanged("down");
		expect(swipe.swiping).toBe(true);
		expect(swipe.end(undefined)).toBe(false);
		expect(swipe.direction).toBeUndefined();

		swipe.start();
		expect(swipe.end("right")).toBe(true);
		expect(swipe.swiping).toBe(false);
		expect(swipe.direction).toBe("right");

		swipe.reset();
		expect(swipe.direction).toBeUndefined();
	});
});
