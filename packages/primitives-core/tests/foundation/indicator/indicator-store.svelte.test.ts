// IndicatorStore: whether an indicator shows, and its presence through its enter and exit.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { IndicatorStore } from "../../../src/foundation/indicator/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** An indicator as its part builds it, connected; the test changes `part.shown`. */
function setup(shown = false) {
	const { scheduler } = createFakePlatform();
	const part = $state({ shown });
	const indicator = new IndicatorStore(() => part, { scheduler });
	root(() => indicator.connect());
	flushSync();
	return { indicator, part, scheduler };
}

describe("IndicatorStore", () => {
	it("is mounted and settled when it starts shown", () => {
		const { indicator } = setup(true);
		expect(indicator.shown).toBe(true);
		expect(indicator.presence.mounted).toBe(true);
		expect(indicator.transitionStatus).toBeUndefined();
	});

	it("enters for a frame once shown", () => {
		const { indicator, part, scheduler } = setup();
		expect(indicator.presence.mounted).toBe(false);
		part.shown = true;
		flushSync();
		expect(indicator.presence.mounted).toBe(true);
		expect(indicator.transitionStatus).toBe("starting");
		scheduler.runFrames();
		flushSync();
		expect(indicator.transitionStatus).toBeUndefined();
	});

	it("stays mounted while it exits, until its exit completes", () => {
		const { indicator, part } = setup(true);
		part.shown = false;
		flushSync();
		expect(indicator.shown).toBe(false);
		expect(indicator.transitionStatus).toBe("ending");
		expect(indicator.presence.mounted).toBe(true);
		expect(indicator.presence.complete()).toBe(true);
		flushSync();
		expect(indicator.presence.mounted).toBe(false);
	});
});
