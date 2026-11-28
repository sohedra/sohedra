// HeldKey: a held Enter or Space auto-repeats onto the element it went down on, never onto one
// that took focus after it went down; other keys always pass.
import { describe, expect, it } from "vitest";

import { HeldKey } from "../../../src/foundation/kernel/index.js";

describe("HeldKey", () => {
	it.each(["Enter", " "])("lets %j repeat on the element it went down on", (key) => {
		const held = new HeldKey();

		expect(held.accepts(key, false)).toBe(true);
		expect(held.accepts(key, true)).toBe(true);
		expect(held.accepts(key, true)).toBe(true);
	});

	it.each(["Enter", " "])(
		"refuses %j repeating on an element focused after it went down",
		(key) => {
			const held = new HeldKey();

			expect(held.accepts(key, true)).toBe(false);
		},
	);

	it("refuses the repeats once the element takes focus again, until the key goes down anew", () => {
		const held = new HeldKey();
		held.accepts("Enter", false);

		held.reset();

		expect(held.accepts("Enter", true)).toBe(false);
		expect(held.accepts("Enter", false)).toBe(true);
		expect(held.accepts("Enter", true)).toBe(true);
	});

	it("refuses the repeats of a press key other than the one that went down", () => {
		const held = new HeldKey();
		held.accepts("Enter", false);

		expect(held.accepts(" ", true)).toBe(false);
	});

	it.each(["ArrowDown", "Tab", "a"])("lets %j repeat wherever it lands", (key) => {
		const held = new HeldKey();

		expect(held.accepts(key, true)).toBe(true);
	});
});
