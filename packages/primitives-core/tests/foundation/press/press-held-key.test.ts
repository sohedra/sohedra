// HeldKey: a held press key auto-repeats onto the element it went down on, never onto one
// that took focus after it went down; other keys always pass.
import { describe, expect, it } from "vitest";

import { HeldKey } from "../../../src/foundation/press/index.js";

describe("HeldKey", () => {
	it.each(["enter", "space"] as const)("lets %j repeat on the element it went down on", (key) => {
		const held = new HeldKey();

		expect(held.accepts(key, false)).toBe(true);
		expect(held.accepts(key, true)).toBe(true);
		expect(held.accepts(key, true)).toBe(true);
	});

	it.each(["enter", "space"] as const)(
		"refuses %j repeating on an element focused after it went down",
		(key) => {
			const held = new HeldKey();

			expect(held.accepts(key, true)).toBe(false);
		},
	);

	it("refuses the repeats once the element takes focus again, until the key goes down anew", () => {
		const held = new HeldKey();
		held.accepts("enter", false);

		held.reset();

		expect(held.accepts("enter", true)).toBe(false);
		expect(held.accepts("enter", false)).toBe(true);
		expect(held.accepts("enter", true)).toBe(true);
	});

	it("refuses the repeats of a press key other than the one that went down", () => {
		const held = new HeldKey();
		held.accepts("enter", false);

		expect(held.accepts("space", true)).toBe(false);
	});

	it("lets a key that presses nothing repeat wherever it lands", () => {
		const held = new HeldKey();

		expect(held.accepts(null, true)).toBe(true);
	});
});
