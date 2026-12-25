import type { ImageRenderable, NativeImage, VideoRenderable } from "@opentui/core";
import { expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import type { TestApp } from "../../helpers/app.ts";
import { PNG } from "../../helpers/option-values.ts";

const Media = svelte`
	<script>
		let { tag, ...options } = $props();
		let later = $state.raw(null);
		export const set = (next) => (later = next);
	</script>
	<svelte:element this={tag} {...later ?? options} />
`;

function shown<Shown>(app: TestApp): Shown {
	// Boundary: each app here holds one element, whose class the caller knows.
	return app.setup.renderer.root.getChildren()[0] as Shown;
}

it("an image loads its bytes once, and keeps them when another option changes", async () => {
	const onLoad = vi.fn((_image: NativeImage) => {});
	const app = await start(Media, { tag: "image", source: PNG, width: 4, height: 2, onLoad });
	const image = shown<ImageRenderable>(app);
	await image.loadPromise;
	const loaded = image.image;
	expect(loaded!.width).toBe(1);
	app.exports.set({ source: PNG, width: 4, height: 2, left: 1, onLoad });
	await app.frame();
	expect(image.image).toBe(loaded);
	expect(onLoad).toHaveBeenCalledOnce();
	expect(onLoad.mock.calls[0]![0].info().format).toBe("png");
});

it("an image goes when its source does", async () => {
	const app = await start(Media, {
		tag: "image",
		source: PNG,
		protocol: "blocks",
		width: 2,
		height: 1,
	});
	const image = shown<ImageRenderable>(app);
	await image.loadPromise;
	expect(await app.frame()).toContain("█");
	app.exports.set({ protocol: "blocks", width: 2, height: 1 });
	expect(await app.frame()).toBe("");
	expect(image.image).toBeNull();
	expect(image.loadError).toBeNull();
});

it("an image that can't be read tells onError, and shows the next source", async () => {
	const onError = vi.fn();
	const onLoad = vi.fn();
	const app = await start(Media, { tag: "image", source: Uint8Array.of(1, 2, 3), onError, onLoad });
	const image = shown<ImageRenderable>(app);
	await image.loadPromise;
	expect(onError).toHaveBeenCalledOnce();
	app.exports.set({ source: PNG, onError, onLoad });
	await app.frame();
	await image.loadPromise;
	expect(onLoad).toHaveBeenCalledOnce();
});

it("an image that goes while it loads calls nothing", async () => {
	const onLoad = vi.fn();
	const onError = vi.fn();
	let arrive = (_bytes: Uint8Array): void => {};
	const body = new ReadableStream<Uint8Array>({
		start(controller) {
			arrive = (bytes) => {
				controller.enqueue(bytes);
				controller.close();
			};
		},
		cancel() {
			arrive = () => {};
		},
	});
	const app = await start(Media, { tag: "image", source: new Response(body), onLoad, onError });
	const image = shown<ImageRenderable>(app);
	const { loadPromise } = image;
	expect(image.loading).toBe(true);
	await app.unmount();
	arrive(PNG);
	await loadPromise;
	expect(image.isDestroyed).toBe(true);
	expect(onLoad).not.toHaveBeenCalled();
	expect(onError).not.toHaveBeenCalled();
});

it.each(["image", "video"])("an invalid first crop of an %s is one error", async (tag) => {
	const onError = vi.fn();
	const crop = { left: 0, top: 0, width: 0, height: 1 };
	const app = await start(Media, { tag, crop, onError });
	await app.frame();
	expect(onError).toHaveBeenCalledOnce();
	expect(String(onError.mock.calls[0]![0])).toContain("positive u32 width");
});

it("a video whose file is missing tells onError once, and again for the next source", async () => {
	const onError = vi.fn();
	const app = await start(Media, {
		tag: "video",
		source: "no-such-file.mp4",
		muted: true,
		onError,
	});
	const video = shown<VideoRenderable>(app);
	expect(onError).toHaveBeenCalledOnce();
	expect(video.ready).toBe(false);
	app.exports.set({ source: "no-such-file.mp4", muted: false, onError });
	await app.frame();
	expect(onError).toHaveBeenCalledOnce();
	app.exports.set({ source: "nor-this.mp4", muted: false, onError });
	await app.frame();
	expect(onError).toHaveBeenCalledTimes(2);
	await app.unmount();
	expect(video.isDestroyed).toBe(true);
});
