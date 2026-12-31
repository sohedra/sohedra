// Avatar.Image's enter and exit: `data-starting-style` as it mounts, `data-ending-style` before it
// unmounts, and neither on an image that must not animate. Animations are on in these cases.
import { flushSync } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { mockImageLoading, TRANSPARENT_IMAGE_DATA_URI } from "../../kit/kit-image.js";
import { injectStyle } from "../../kit/kit-style.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";

const EXIT_ANIMATION = (duration: string) => `
	@keyframes test-anim {
		to {
			opacity: 0;
		}
	}

	.animation-test-image[data-ending-style] {
		animation: test-anim ${duration};
	}
`;

let restoreImage: () => void = () => {};

beforeEach(() => {
	restoreImage = mockImageLoading({ completeOnSet: true }).restore;
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
});

afterEach(() => {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
});

describe("Avatar.Image", () => {
	describe("animations", () => {
		it("triggers enter animation via data-starting-style when mounting", async () => {
			let transitionFinished = false;
			const getAnimations = vi.fn((): Animation[] => []);

			injectStyle(`
				.animation-test-image {
					transition: opacity 1ms;
				}

				.animation-test-image[data-starting-style],
				.animation-test-image[data-ending-style] {
					opacity: 0;
				}
			`);

			const screen = await render(AvatarDemo, {
				imageProps: {
					class: "animation-test-image",
					"data-testid": "image",
					ontransitionend: () => {
						transitionFinished = true;
					},
					[createAttachmentKey()]: (element: HTMLImageElement) => {
						element.getAnimations = getAnimations;
					},
				},
				fallbackProps: null,
				showSrc: "avatar.png",
			});
			expect(screen.getByTestId("image").query()).toBe(null);

			// A real click can take a frame, after which `data-starting-style` is gone: the element's
			// own click, which no input waits on. Read while the image has it.
			(screen.getByText("Show image").element() as HTMLElement).click();
			flushSync();
			expect(getComputedStyle(screen.getByTestId("image").element()).opacity).toBe("0");

			await vi.waitFor(() => {
				expect(transitionFinished).toBe(true);
			});

			expect(screen.getByTestId("image").query()).not.toBe(null);
			expect(getAnimations).not.toHaveBeenCalled();
		});

		it("applies data-ending-style before unmount", async () => {
			injectStyle(EXIT_ANIMATION("1ms"));

			const screen = await render(AvatarDemo, {
				imageProps: { class: "animation-test-image", "data-testid": "image" },
				fallbackProps: null,
				initialSrc: "avatar.png",
			});
			expect(screen.getByTestId("image").query()).not.toBe(null);

			// A real click can take a frame, long enough for the 1 ms animation to finish: the
			// element's own click, which no input waits on.
			(screen.getByText("Clear source").element() as HTMLElement).click();

			await expect.element(screen.getByTestId("image")).toHaveAttribute("data-ending-style");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").query()).toBe(null);
			});
		});

		it("does not apply the not-loaded state attributes without keepMounted", async () => {
			injectStyle(EXIT_ANIMATION("200ms"));

			const screen = await render(AvatarDemo, {
				imageProps: { class: "animation-test-image", "data-testid": "image" },
				fallbackProps: null,
				initialSrc: "avatar.png",
			});

			await userEvent.click(screen.getByText("Clear source"));

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).toHaveAttribute("data-ending-style");
			});

			// The status attributes belong to `keepMounted`. In the default mode the element only
			// exists once the image loaded, so it must not pick them up while it animates out.
			expect(screen.getByTestId("image").element()).not.toHaveAttribute("data-error");
			expect(screen.getByTestId("image").element()).not.toHaveAttribute("data-loading");
		});

		it("does not apply data-ending-style with keepMounted", async () => {
			restoreImage();
			injectStyle(EXIT_ANIMATION("1ms"));

			const imageProps = {
				class: "animation-test-image",
				"data-testid": "image",
				keepMounted: true,
			};
			const screen = await render(AvatarDemo, {
				imageProps: { ...imageProps, src: TRANSPARENT_IMAGE_DATA_URI },
				fallbackProps: null,
			});

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).not.toHaveAttribute("data-loading");
			});

			// The element never unmounts, so an exit animation would run and then reverse itself.
			// `data-loading` carries the state instead. Recorded, as a fast 404 settles before the
			// rerender returns.
			const image = screen.getByTestId("image").element();
			const seen = new Set<string>();
			const record = () => {
				for (const state of ["data-loading", "data-ending-style"]) {
					if (image.hasAttribute(state)) {
						seen.add(state);
					}
				}
			};
			const observer = new MutationObserver(record);
			observer.observe(image, { attributes: true });
			onTestFinished(() => observer.disconnect());
			await screen.rerender({ imageProps: { ...imageProps, src: "/missing-avatar.png" } });
			record();

			expect(seen.has("data-ending-style")).toBe(false);
			expect(seen.has("data-loading")).toBe(true);
		});
	});
});
