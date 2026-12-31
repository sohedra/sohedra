// Avatar.Image: the native props it passes on, its preload and `onLoadingStatusChange`, and with
// `keepMounted` its element loading in place. A kept-mounted image the test settles is lazy and far
// below the viewport (`pending`); its `load` and `error` are synthetic, as no real input sends them.
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import { mockImageLoading, preloadImage, TRANSPARENT_IMAGE_DATA_URI } from "../../kit/kit-image.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";
import AvatarRenderImage from "./fixtures/avatar-render-image.svelte";
import AvatarRenderProps from "./fixtures/avatar-render-props.svelte";

let restoreImage: () => void = () => {};

function installImageMock(options?: Parameters<typeof mockImageLoading>[0]) {
	restoreImage();
	const imageMock = mockImageLoading(options);
	restoreImage = imageMock.restore;
	return imageMock;
}

/** Real `window.Image` for the rest of the test. */
function useRealImage() {
	restoreImage();
	restoreImage = () => {};
}

beforeEach(() => {
	restoreImage = mockImageLoading({ completeOnSet: true }).restore;
});

describe("Avatar.Image", () => {
	it("passes native image props to the rendered image", async () => {
		const screen = await render(AvatarDemo, {
			imageProps: {
				crossorigin: "anonymous",
				"data-testid": "image",
				referrerpolicy: "no-referrer",
				sizes: "48px",
				src: "avatar.png",
				srcset: "avatar.png 1x, avatar@2x.png 2x",
			},
			fallbackProps: null,
		});

		const image = screen.getByTestId("image");
		await expect.element(image).toHaveAttribute("crossorigin", "anonymous");
		await expect.element(image).toHaveAttribute("referrerpolicy", "no-referrer");
		await expect.element(image).toHaveAttribute("sizes", "48px");
		await expect.element(image).toHaveAttribute("srcset", "avatar.png 1x, avatar@2x.png 2x");
	});

	it("shows the image when only srcSet is provided", async () => {
		const screen = await render(AvatarDemo, {
			imageProps: { "data-testid": "image", sizes: "48px", srcset: "avatar.png 1x" },
		});

		await expect.element(screen.getByTestId("image")).toHaveAttribute("srcset", "avatar.png 1x");
		expect(screen.getByText("JD").query()).toBe(null);
	});

	it("passes responsive image props to the loading probe", async () => {
		const imageMock = installImageMock();

		await render(AvatarDemo, {
			imageProps: {
				sizes: "48px",
				src: "fallback.png",
				srcset: "avatar.png 1x, avatar@2x.png 2x",
			},
			fallbackProps: null,
		});

		expect(imageMock.images[0]!.sizes).toBe("48px");
		expect(imageMock.images[0]!.srcset).toBe("avatar.png 1x, avatar@2x.png 2x");
		expect(imageMock.images[0]!.src).toBe("fallback.png");
	});

	it("shows the image immediately for a cached src", async () => {
		const screen = await render(AvatarDemo, {
			imageProps: { src: "https://example.com/cached-avatar.png", alt: "Jane Doe" },
		});

		await expect
			.element(screen.getByRole("img"))
			.toHaveAttribute("src", "https://example.com/cached-avatar.png");
		expect(screen.getByText("JD").query()).toBe(null);
	});

	describe("prop: onLoadingStatusChange", () => {
		it("fires when the image loads", async () => {
			const imageMock = installImageMock();
			const onLoadingStatusChange = vi.fn();

			await render(AvatarDemo, {
				imageProps: { src: "avatar.png", onLoadingStatusChange },
				fallbackProps: null,
			});

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("loading");
			});

			imageMock.images.at(-1)?.onload?.();

			await vi.waitFor(() => {
				expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
					"loading",
					"loaded",
				]);
			});
		});

		it("fires when the image errors", async () => {
			const imageMock = installImageMock();
			const onLoadingStatusChange = vi.fn();

			await render(AvatarDemo, {
				imageProps: { src: "avatar.png", onLoadingStatusChange },
				fallbackProps: null,
			});

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("loading");
			});

			imageMock.images.at(-1)?.onerror?.();

			await vi.waitFor(() => {
				expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
					"loading",
					"error",
				]);
			});
		});

		it("fires for cached image errors without emitting idle", async () => {
			installImageMock({ completeOnSet: true, naturalWidth: 0 });
			const onLoadingStatusChange = vi.fn();

			await render(AvatarDemo, {
				imageProps: { src: "avatar.png", onLoadingStatusChange },
				fallbackProps: null,
			});

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("error");
			});

			expect(onLoadingStatusChange).not.toHaveBeenCalledWith("idle");
		});
	});

	describe("prop: keepMounted", () => {
		it("mounts the image while loading without preloading it", async () => {
			const imageMock = installImageMock();

			const screen = await render(AvatarDemo, {
				imageProps: { "data-testid": "image", keepMounted: true, src: "avatar.png" },
				pending: true,
			});

			await expect.element(screen.getByTestId("image")).toHaveAttribute("src", "avatar.png");
			expect(screen.getByText("JD").query()).not.toBe(null);
			expect(imageMock.images.length).toBe(0);
		});

		it("derives the status from the rendered element load event", async () => {
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
					onLoadingStatusChange,
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				"loading",
				"loaded",
			]);
		});

		it("keeps the image mounted when it fails to load", async () => {
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
					onLoadingStatusChange,
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "error");

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("error");
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				"loading",
				"error",
			]);
			expect(screen.getByTestId("image").query()).not.toBe(null);
			expect(screen.getByText("JD").query()).not.toBe(null);
		});

		it("calls the user onError handler", async () => {
			const onError = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
					onerror: onError,
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "error");

			await vi.waitFor(() => {
				expect(onError).toHaveBeenCalledTimes(1);
			});
			expect(screen.getByText("JD").query()).not.toBe(null);
		});

		it("calls the user onLoad handler", async () => {
			const onLoad = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
					onload: onLoad,
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(onLoad).toHaveBeenCalledTimes(1);
			});
			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
		});

		it("lets a user handler prevent the status update", async () => {
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					onload: (event: SohedraEvent<Event>) => event.preventSohedraHandler(),
					onLoadingStatusChange,
					src: "avatar.png",
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await expect.element(screen.getByTestId("image")).toHaveAttribute("data-loading");
			expect(screen.getByText("JD").query()).not.toBe(null);
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(["loading"]);
		});

		it("resets the status when a rendered image changes source", async () => {
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarRenderImage, {
				src: "avatar-1.png",
				onLoadingStatusChange,
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await screen.rerender({ src: "avatar-2.png" });

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("loading");
			});
			expect(screen.getByText("JD").query()).not.toBe(null);

			// The reset status must be able to resolve again from the new load.
			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				"loading",
				"loaded",
			]);
		});

		it("resets the status when the src prop changes", async () => {
			const onLoadingStatusChange = vi.fn();
			const imageProps = { "data-testid": "image", keepMounted: true, onLoadingStatusChange };

			const screen = await render(AvatarDemo, {
				imageProps: { ...imageProps, src: "avatar-1.png" },
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await screen.rerender({ imageProps: { ...imageProps, src: "avatar-2.png" } });

			await vi.waitFor(() => {
				expect(onLoadingStatusChange).toHaveBeenCalledWith("loading");
			});
			expect(screen.getByText("JD").query()).not.toBe(null);
		});

		it("loads the image without a detached preload", async () => {
			// Fails the test if the detached preload is used.
			useRealImage();
			const OriginalImage = window.Image;
			const constructed: unknown[] = [];
			class TrackedImage extends OriginalImage {
				constructor() {
					super();
					constructed.push(this);
				}
			}
			window.Image = TrackedImage as typeof window.Image;
			restoreImage = () => {
				window.Image = OriginalImage;
			};

			const screen = await render(AvatarDemo, {
				imageProps: {
					"data-testid": "image",
					keepMounted: true,
					src: TRANSPARENT_IMAGE_DATA_URI,
					alt: "Jane Doe",
				},
			});

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			await expect
				.element(screen.getByTestId("image"))
				.toHaveAttribute("src", TRANSPARENT_IMAGE_DATA_URI);
			expect(constructed.length).toBe(0);
			restoreImage();
		});

		it("reports an error when there is no source", async () => {
			useRealImage();
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarDemo, {
				imageProps: { "data-testid": "image", keepMounted: true, onLoadingStatusChange },
			});

			// A source-less image is `complete` with `naturalWidth === 0`, which resolves to `error`
			// without waiting for an event.
			await expect.element(screen.getByText("JD")).toBeInTheDocument();
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(["error"]);
			expect(screen.getByText("JD").query()).not.toBe(null);
		});

		it("preserves loaded status when the render element changes", async () => {
			useRealImage();
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarRenderImage, {
				class: "initial",
				src: TRANSPARENT_IMAGE_DATA_URI,
				onLoadingStatusChange,
			});

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			onLoadingStatusChange.mockClear();

			await screen.rerender({ class: "updated" });

			await expect.element(screen.getByTestId("image")).toHaveClass("updated");
			expect(onLoadingStatusChange).not.toHaveBeenCalled();
		});

		it("marks the not-loaded states with data attributes", async () => {
			const screen = await render(AvatarDemo, {
				imageProps: { "data-testid": "image", keepMounted: true, src: "avatar.png" },
				pending: true,
			});

			await expect.element(screen.getByTestId("image")).toHaveAttribute("data-loading");

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).not.toHaveAttribute("data-loading");
			});
			expect(screen.getByTestId("image").element()).not.toHaveAttribute("data-error");

			dispatch(screen.getByTestId("image"), "error");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).toHaveAttribute("data-error");
			});
		});

		it("does not override source props in a render callback", async () => {
			const screen = await render(AvatarRenderProps);

			const image = screen.getByTestId("image");
			await expect.element(image).toHaveAttribute("sizes", "48px");
			await expect.element(image).toHaveAttribute("src", "avatar.png");
			await expect.element(image).toHaveAttribute("srcset", "avatar.png 1x");
		});

		it("applies the source props after the ones configuring the request", async () => {
			let keys: string[] = [];

			await render(AvatarRenderProps, {
				onKeys: (next: string[]) => {
					keys = next;
				},
			});

			// Browsers start fetching as soon as `src` lands. Anything configuring that request has
			// to be applied before it.
			expect(keys.indexOf("src")).toBeGreaterThan(keys.indexOf("loading"));
			expect(keys.indexOf("src")).toBeGreaterThan(keys.indexOf("sizes"));
			expect(keys.indexOf("src")).toBeGreaterThan(keys.indexOf("srcset"));
		});

		it("keeps the status reported by an element that does not forward a ref", async () => {
			useRealImage();
			const onLoadingStatusChange = vi.fn();

			const screen = await render(AvatarRenderImage, {
				class: "initial",
				src: TRANSPARENT_IMAGE_DATA_URI,
				dropAttachments: true,
				onLoadingStatusChange,
			});

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});

			// Without an element to read, nothing may overwrite the status the `load` event already
			// reported, or the fallback reappears over a loaded image.
			await screen.rerender({ class: "updated" });

			expect(screen.getByText("JD").query()).toBe(null);
			// No element to read means no `loading` is reported, but nothing overwrites `loaded`.
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual(["loaded"]);
		});

		it("resets the status when the source changes to an unloaded one", async () => {
			useRealImage();
			// The first source must be cached for it to resolve without `loading`, whichever test
			// ran before.
			await preloadImage(TRANSPARENT_IMAGE_DATA_URI);
			const onLoadingStatusChange = vi.fn();
			const imageProps = { "data-testid": "image", keepMounted: true, onLoadingStatusChange };

			const screen = await render(AvatarDemo, {
				imageProps: { ...imageProps, src: TRANSPARENT_IMAGE_DATA_URI },
			});

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});

			// The browser reports `complete === false` synchronously after the source changes,
			// which is what the reset relies on. The local 404 can settle before the awaited
			// rerender returns, so the image's states are recorded as they change.
			const image = screen.getByTestId("image").element();
			const states: string[] = [];
			const record = () => {
				for (const state of ["data-loading", "data-error"]) {
					if (image.hasAttribute(state) && states.at(-1) !== state) {
						states.push(state);
					}
				}
			};
			const observer = new MutationObserver(record);
			observer.observe(image, { attributes: true });
			onTestFinished(() => observer.disconnect());
			await screen.rerender({ imageProps: { ...imageProps, src: "/missing-avatar.png" } });
			record();

			expect(states[0]).toBe("data-loading");

			// The 404 is a real request: under a loaded full-suite run it can take over a second.
			await vi.waitFor(
				() => {
					expect(screen.getByTestId("image").element()).toHaveAttribute("data-error");
				},
				{ timeout: 5000 },
			);
			// The cached first source resolves when the element attaches, so it never reports
			// `loading`; the swap to an unloaded source does.
			expect(onLoadingStatusChange.mock.calls.map(([status]) => status)).toEqual([
				"loaded",
				"loading",
				"error",
			]);
		});
	});
});
