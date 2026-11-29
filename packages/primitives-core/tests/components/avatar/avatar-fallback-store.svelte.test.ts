// AvatarFallbackStore: shown while its avatar's image hasn't loaded, after an optional delay on the
// platform's clock that, once passed, stays passed.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { AvatarFallbackStore, AvatarStore } from "../../../src/components/avatar/index.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** The store as Avatar.Fallback builds it, connected in an effect root, with its avatar. */
function setup(initialDelay: number | undefined) {
	const platform = createFakePlatform();
	const root = new AvatarStore();
	const props = $state({ delay: initialDelay });
	const store = new AvatarFallbackStore(() => props, { root, scheduler: platform.scheduler });
	const destroy = effectRoot(() => store.connect());
	flushSync();
	return { platform, root, props, store, destroy };
}

describe("AvatarFallbackStore", () => {
	it("shows at once without a delay, and hides while the image is loaded", () => {
		const { root, store } = setup(undefined);
		expect(store.mounted).toBe(true);
		root.image.claim({}, { imageLoadingStatus: "loaded" });
		expect(store.mounted).toBe(false);
	});

	it("waits out a delay on the platform's clock", () => {
		const { platform, store } = setup(100);
		expect(store.mounted).toBe(false);
		platform.scheduler.advance(99);
		expect(store.mounted).toBe(false);
		platform.scheduler.advance(1);
		expect(store.mounted).toBe(true);
	});

	it("stays shown once shown, whatever the delay becomes", () => {
		const { platform, props, store } = setup(100);
		props.delay = undefined;
		flushSync();
		expect(store.mounted).toBe(true);
		props.delay = 100;
		flushSync();
		expect(store.mounted).toBe(true);
		expect(platform.scheduler.pending.timeouts).toBe(1);
	});

	it("cancels a pending delay on destroy", () => {
		const { platform, destroy } = setup(100);
		destroy();
		expect(platform.scheduler.pending.timeouts).toBe(0);
	});

	it("gives its state the avatar's loading status", () => {
		const { root, store } = setup(undefined);
		expect(store.state).toEqual({ imageLoadingStatus: "idle" });
		root.image.claim({}, { imageLoadingStatus: "error" });
		expect(store.state).toEqual({ imageLoadingStatus: "error" });
		expect(store.mounted).toBe(true);
	});
});
