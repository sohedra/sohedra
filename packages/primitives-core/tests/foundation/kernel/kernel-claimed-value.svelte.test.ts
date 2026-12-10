// ClaimedValue: a slot the newest claim holds, released only by the token that holds it, and the
// reserved value it names before its first effects run: the one it expects, or the one a part took.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { ClaimedValue } from "../../../src/foundation/kernel/index.js";
import { root, track } from "../../kit/kit-effects.svelte.js";

describe("ClaimedValue", () => {
	it("is unclaimed at first", () => {
		expect(new ClaimedValue<string>().current).toBeUndefined();
	});

	it("is held by the newest claim; a stale release is ignored", () => {
		const slot = new ClaimedValue<string>();
		const releaseA = slot.claim({}, "a");
		const releaseB = slot.claim({}, "b");
		expect(slot.current).toBe("b");
		releaseA();
		expect(slot.current).toBe("b");
		releaseB();
		expect(slot.current).toBeUndefined();
	});

	it("lets the holder re-claim with a new value", () => {
		const slot = new ClaimedValue<string>();
		const token = {};
		const first = slot.claim(token, "a");
		const second = slot.claim(token, "b");
		expect(slot.current).toBe("b");
		// Same token: either release clears the slot.
		first();
		expect(slot.current).toBeUndefined();
		second();
		expect(slot.current).toBeUndefined();
	});
});

describe("ClaimedValue with a reserved value", () => {
	it("names the reserved value it expects until its first effects run, then only a claim", () => {
		const slot = new ClaimedValue<string>({ reserved: "r", expected: () => true });
		expect(slot.current).toBe("r");

		root(() => slot.connect());
		flushSync();

		expect(slot.current).toBeUndefined();
		const release = slot.claim({}, "r");
		expect(slot.current).toBe("r");
		release();
		expect(slot.current).toBeUndefined();
	});

	it("names nothing it doesn't expect until a part takes the reserved value", () => {
		const slot = new ClaimedValue<string>({ reserved: "r" });
		expect(slot.current).toBeUndefined();

		const reservation = slot.reserve();
		expect(reservation?.value).toBe("r");
		reservation?.assume("r");

		expect(slot.current).toBe("r");
	});

	it("names what the part that took the reserved value assumes: its own id, or nothing", () => {
		const slot = new ClaimedValue<string>({ reserved: "r", expected: () => true });
		const reservation = slot.reserve();

		reservation?.assume("own");
		expect(slot.current).toBe("own");
		reservation?.assume(undefined);
		expect(slot.current).toBeUndefined();
	});

	it("gives the reserved value to one part at a time", () => {
		const slot = new ClaimedValue<string>({ reserved: "r" });
		const first = slot.reserve();
		expect(slot.reserve()).toBeUndefined();

		first?.release();

		expect(slot.reserve()?.value).toBe("r");
	});

	it("follows what it expects while nothing took the reserved value", () => {
		const expected = $state({ value: false });
		const slot = new ClaimedValue<string>({ reserved: "r", expected: () => expected.value });
		const runs = track(() => slot.current).runs;

		expected.value = true;
		flushSync();

		expect(runs).toEqual([undefined, "r"]);
	});

	it("reserves nothing without a reserved value", () => {
		expect(new ClaimedValue<string>().reserve()).toBeUndefined();
	});
});
