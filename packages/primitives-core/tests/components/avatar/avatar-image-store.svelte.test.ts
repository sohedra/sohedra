// AvatarImageStore: its status as the platform reports it, to the callback and its avatar; its
// presence, preloaded or loading in place (`keepMounted`, or a platform that can't preload); the
// not-loaded marks of a held element; and the source a platform reports.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { AvatarImageStore, AvatarStore } from "../../../src/components/avatar/index.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** The store as Avatar.Image builds it, connected in an effect root, with its avatar. */
function setup(options: { preload?: boolean; keepMounted?: boolean } = {}) {
	const platform = createFakePlatform();
	const root = new AvatarStore();
	const onLoadingStatusChange = vi.fn();
	const store = new AvatarImageStore(
		() => ({
			keepMounted: options.keepMounted,
			onLoadingStatusChange,
			preload: options.preload,
		}),
		{ root, scheduler: platform.scheduler },
	);
	const destroy = effectRoot(() => store.connect());
	flushSync();
	return { platform, root, store, onLoadingStatusChange, destroy };
}

/** An in-place image that loaded and settled. */
function loaded() {
	const context = setup({ preload: false });
	context.store.setSource(true);
	context.store.setStatus("loaded");
	flushSync();
	context.platform.scheduler.runFrames();
	flushSync();
	return context;
}

describe("AvatarImageStore", () => {
	it("reports each status change once to the callback and the root", () => {
		const { root, store, onLoadingStatusChange } = setup();
		store.setStatus("loading");
		store.setStatus("loading");
		store.setStatus("loaded");
		expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
			"loading",
			"loaded",
		]);
		expect(root.imageLoadingStatus).toBe("loaded");
	});

	it("mounts a preloaded image once loaded, animating in, and unmounts after it leaves", () => {
		const { platform, store } = setup();
		expect(store.mounted).toBe(false);
		store.setStatus("loaded");
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.state.transitionStatus).toBe("starting");
		platform.scheduler.runFrames();
		expect(store.state.transitionStatus).toBe(undefined);
		store.setStatus("error");
		flushSync();
		expect(store.state.transitionStatus).toBe("ending");
		store.presence.complete();
		expect(store.mounted).toBe(false);
	});

	it("keeps a kept-mounted image rendered, hidden and marked until it loads", () => {
		const { store } = setup({ keepMounted: true });
		expect(store.mounted).toBe(true);
		expect(store.hidden).toBe(true);
		store.syncElementStatus("loading");
		expect(store.loading).toBe(true);
		store.setStatus("error");
		expect(store.error).toBe(true);
		expect(store.hidden).toBe(true);
		flushSync();
		expect(store.state.transitionStatus).toBe(undefined);
	});

	it("shows a kept-mounted image already loaded on its first read without animating in", () => {
		const { store } = setup({ keepMounted: true });
		store.syncElementStatus("loaded");
		flushSync();
		expect(store.hidden).toBe(false);
		expect(store.state.transitionStatus).toBe(undefined);
	});

	it("animates a kept-mounted image in when it loads after its first read", () => {
		const { store } = setup({ keepMounted: true });
		store.syncElementStatus("loading");
		store.syncElementStatus("loaded");
		flushSync();
		expect(store.state.transitionStatus).toBe("starting");
	});

	it("puts the root back to idle when the image goes away", () => {
		const { root, store, destroy } = setup();
		store.setStatus("loaded");
		destroy();
		expect(root.imageLoadingStatus).toBe("idle");
	});

	it("gives its state the loading status and the transition status", () => {
		const { store } = setup();
		expect(store.state).toEqual({ imageLoadingStatus: "idle", transitionStatus: undefined });
		store.setStatus("loaded");
		flushSync();
		expect(store.state).toEqual({ imageLoadingStatus: "loaded", transitionStatus: "starting" });
	});
});

describe("AvatarImageStore without preload", () => {
	it("loads in place: mounted and hidden before its source is known and while it loads", () => {
		const { store } = setup({ preload: false });
		expect(store.preloads).toBe(false);
		expect(store.mounted).toBe(true);
		expect(store.hidden).toBe(true);
		expect(store.loading).toBe(false);
		store.setSource(true);
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.loading).toBe(true);
		expect(store.hidden).toBe(true);
		expect(store.error).toBe(false);
		expect(store.state.transitionStatus).toBe(undefined);
	});

	it("animates in once loaded and is no longer marked or hidden", () => {
		const { platform, store } = setup({ preload: false });
		store.setSource(true);
		store.setStatus("loaded");
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.state.transitionStatus).toBe("starting");
		expect(store.loading).toBe(false);
		expect(store.hidden).toBe(false);
		platform.scheduler.runFrames();
		expect(store.state.transitionStatus).toBe(undefined);
	});

	it("is not mounted after an error before it loaded", () => {
		const { store } = setup({ preload: false });
		store.setSource(true);
		store.setStatus("error");
		flushSync();
		expect(store.mounted).toBe(false);
		expect(store.error).toBe(false);
		expect(store.hidden).toBe(false);
	});

	it("is not mounted without a source", () => {
		const { store } = setup({ preload: false });
		store.setSource(false);
		flushSync();
		expect(store.imageLoadingStatus).toBe("error");
		expect(store.mounted).toBe(false);
	});

	it("animates out after an error once loaded, and unmounts when the exit completes", () => {
		const { store } = loaded();
		store.setStatus("error");
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.state.transitionStatus).toBe("ending");
		expect(store.error).toBe(false);
		store.presence.complete();
		flushSync();
		expect(store.mounted).toBe(false);
	});

	it("stays mounted without an exit animation when the source changes once loaded", () => {
		const { store } = loaded();
		store.setSource(true);
		flushSync();
		expect(store.imageLoadingStatus).toBe("loading");
		expect(store.mounted).toBe(true);
		expect(store.state.transitionStatus).toBe(undefined);
		expect(store.loading).toBe(true);
		expect(store.hidden).toBe(true);
		store.presence.complete();
		flushSync();
		expect(store.mounted).toBe(true);
		store.setStatus("loaded");
		flushSync();
		expect(store.state.transitionStatus).toBe("starting");
	});

	it("mounts again to load a new source after an error", () => {
		const { store } = setup({ preload: false });
		store.setSource(true);
		store.setStatus("error");
		flushSync();
		expect(store.mounted).toBe(false);
		store.setSource(true);
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.loading).toBe(true);
		store.setStatus("loaded");
		flushSync();
		expect(store.state.transitionStatus).toBe("starting");
	});

	it("shows an element already loaded on its first read without animating in", () => {
		const { store } = setup({ preload: false });
		store.syncElementStatus("loaded");
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.hidden).toBe(false);
		expect(store.state.transitionStatus).toBe(undefined);
	});

	it("keeps a kept-mounted image rendered and marked after an error, as with preload", () => {
		const { store } = setup({ preload: false, keepMounted: true });
		store.setSource(true);
		store.setStatus("error");
		flushSync();
		expect(store.mounted).toBe(true);
		expect(store.error).toBe(true);
		expect(store.hidden).toBe(true);
		expect(store.state.transitionStatus).toBe(undefined);
	});
});

describe("AvatarImageStore.setSource", () => {
	it("reports an error without a source, once, to the callback and the root", () => {
		const { root, store, onLoadingStatusChange } = setup();
		store.setSource(false);
		store.setSource(false);
		expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(["error"]);
		expect(root.imageLoadingStatus).toBe("error");
	});

	it("starts loading with a source", () => {
		const { store } = setup();
		store.setSource(true);
		expect(store.imageLoadingStatus).toBe("loading");
	});

	it("reports a load the platform already knows ended without passing through loading", () => {
		const { store, onLoadingStatusChange } = setup();
		store.setSource(true, "loaded");
		store.setSource(true, "error");
		expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(["loaded", "error"]);
	});

	it("does not mount a preloaded image while it loads or after an error", () => {
		const { store } = setup();
		expect(store.preloads).toBe(true);
		expect(store.mounted).toBe(false);
		store.setSource(true);
		flushSync();
		expect(store.mounted).toBe(false);
		expect(store.loading).toBe(false);
		store.setSource(false);
		flushSync();
		expect(store.mounted).toBe(false);
	});
});
