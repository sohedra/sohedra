// One tap, however many listeners the binding hands a copy of it to, is one object for core.
import { describe, expect, it } from "vitest";

import { sameTap } from "../../../src/foundation/kernel/index.js";

const tap = (timestamp: number, uid: number) => ({ type: "tap", timestamp, target: { uid } });

describe("sameTap", () => {
	it("gives the copies of one tap the first copy's object", () => {
		const first = tap(1, 7);
		expect(sameTap(first)).toBe(first);
		expect(sameTap(tap(1, 7))).toBe(first);
	});

	it("keeps taps at another time or on another target apart", () => {
		const first = sameTap(tap(2, 7));
		expect(sameTap(tap(3, 7))).not.toBe(first);
		expect(sameTap(tap(3, 8))).not.toBe(sameTap(tap(3, 7)));
	});
});
