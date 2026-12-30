import { describe, expect, it } from "vitest";

import { sameEvent } from "../../../src/foundation/kernel/index.js";

const tap = (timestamp: number, uid: number) => ({ type: "tap", timestamp, target: { uid } });

describe("sameEvent", () => {
	it("gives the copies of one tap the first copy's object", () => {
		const first = tap(1, 7);
		expect(sameEvent(first)).toBe(first);
		expect(sameEvent(tap(1, 7))).toBe(first);
	});

	it("keeps taps at another time or on another target apart", () => {
		const first = sameEvent(tap(2, 7));
		expect(sameEvent(tap(3, 7))).not.toBe(first);
		expect(sameEvent(tap(3, 8))).not.toBe(sameEvent(tap(3, 7)));
	});
});
