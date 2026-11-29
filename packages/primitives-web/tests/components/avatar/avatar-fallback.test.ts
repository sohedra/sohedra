// Avatar.Fallback: shown until the image loads and again once it goes, and its `delay` on fake
// timers (DOM read with a plain `expect` after `settle()`, since `expect.element` advances fake
// time). The preload is a stand-in that settles each source as the case says.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { type ImageStatus, mockLoadingStatus } from "../../kit/kit-image.js";
import { injectStyle } from "../../kit/kit-style.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";

let restoreImage: () => void = () => {};

function mockStatus(getStatus: (src: string | undefined) => ImageStatus) {
	restoreImage();
	restoreImage = mockLoadingStatus(getStatus);
}

beforeEach(() => {
	mockStatus(() => "idle");
});

describe("Avatar.Fallback", () => {
	it("renders no children once the image loaded", async () => {
		mockStatus(() => "loaded");

		const screen = await render(AvatarDemo, {
			imageProps: { src: "avatar.png" },
			fallbackProps: { "data-testid": "fallback" },
		});

		await vi.waitFor(() => {
			expect(screen.getByTestId("fallback").query()).toBe(null);
		});
	});

	it("renders the fallback when the image fails to load", async () => {
		mockStatus(() => "error");

		const screen = await render(AvatarDemo, { fallbackText: "AC" });

		await vi.waitFor(() => {
			expect(screen.getByText("AC").query()).not.toBe(null);
		});
	});

	it("shows the fallback when a loaded image is unmounted", async () => {
		mockStatus(() => "loaded");

		const screen = await render(AvatarDemo, {
			imageProps: { "data-testid": "image", src: "avatar.png" },
			fallbackProps: { "data-testid": "fallback" },
			fallbackText: "AC",
		});

		await vi.waitFor(() => {
			expect(screen.getByTestId("fallback").query()).toBe(null);
		});
		expect(screen.getByTestId("image").query()).not.toBe(null);

		await userEvent.click(screen.getByText("Hide image"));

		await vi.waitFor(() => {
			expect(screen.getByTestId("fallback").query()).not.toBe(null);
		});
		expect(screen.getByTestId("image").query()).toBe(null);
	});

	describe("prop: delay", () => {
		beforeEach(() => {
			vi.useFakeTimers({
				toFake: [
					"setTimeout",
					"clearTimeout",
					"setInterval",
					"clearInterval",
					"Date",
					"performance",
				],
			});
		});
		afterEach(() => {
			vi.useRealTimers();
		});

		it("shows the fallback when the delay has elapsed", async () => {
			const screen = await render(AvatarDemo, {
				fallbackProps: { delay: 100 },
				fallbackText: "AC",
			});
			await settle();

			expect(screen.getByText("AC").query()).toBe(null);

			vi.advanceTimersByTime(100);
			await settle();

			expect(screen.getByText("AC").query()).not.toBe(null);
		});

		it("shows the fallback immediately when delay is 0", async () => {
			mockStatus(() => "error");

			const screen = await render(AvatarDemo, { fallbackProps: { delay: 0 }, fallbackText: "AC" });

			// No timers are advanced: `delay={0}` must render synchronously on mount.
			expect(screen.getByText("AC").query()).not.toBe(null);
		});

		it("shows the fallback when delay changes to 0", async () => {
			mockStatus(() => "error");

			const screen = await render(AvatarDemo, {
				fallbackProps: { delay: 100 },
				fallbackText: "AC",
			});
			await settle();

			expect(screen.getByText("AC").query()).toBe(null);

			await screen.rerender({ fallbackProps: { delay: 0 } });

			expect(screen.getByText("AC").query()).not.toBe(null);
		});

		it("keeps the fallback visible when delay changes from undefined to a number", async () => {
			mockStatus(() => "error");

			const screen = await render(AvatarDemo, { fallbackProps: {}, fallbackText: "AC" });

			expect(screen.getByText("AC").query()).not.toBe(null);

			await screen.rerender({ fallbackProps: { delay: 100 } });

			expect(screen.getByText("AC").query()).not.toBe(null);
		});

		it("keeps the fallback visible across a number -> undefined -> number delay change", async () => {
			mockStatus(() => "error");

			const screen = await render(AvatarDemo, {
				fallbackProps: { delay: 100 },
				fallbackText: "AC",
			});
			await settle();

			// Fallback is hidden until the delay elapses.
			expect(screen.getByText("AC").query()).toBe(null);

			// Removing the delay before it elapses shows the fallback immediately.
			await screen.rerender({ fallbackProps: { delay: undefined } });
			expect(screen.getByText("AC").query()).not.toBe(null);

			// Restoring the delay must not re-hide the already-visible fallback.
			await screen.rerender({ fallbackProps: { delay: 100 } });
			expect(screen.getByText("AC").query()).not.toBe(null);
		});
	});

	it("keeps fallback mounted and image unmounted while the image is loading", async () => {
		mockStatus((src) => (src ? "loading" : "error"));

		const screen = await render(AvatarDemo, {
			imageProps: { "data-testid": "image" },
			fallbackProps: { "data-testid": "fallback" },
			fallbackText: "AC",
			showSrc: "avatar.png",
		});

		await expect.element(screen.getByTestId("fallback")).toBeInTheDocument();
		expect(screen.getByTestId("image").query()).toBe(null);
		expect(screen.getByTestId("fallback").query()).not.toBe(null);

		await userEvent.click(screen.getByText("Show image"));

		expect(screen.getByTestId("image").query()).toBe(null);
		expect(screen.getByTestId("fallback").query()).not.toBe(null);
	});

	describe("regression", () => {
		afterEach(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});

		it("keeps only one of image or fallback mounted when switching to image", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			mockStatus((src) => (src ? "loaded" : "error"));

			injectStyle(`
				@keyframes test-exit {
					to {
						opacity: 0;
					}
				}

				.animation-test-fallback[data-ending-style] {
					animation: test-exit 2s;
				}
			`);

			const screen = await render(AvatarDemo, {
				imageProps: { "data-testid": "image" },
				fallbackProps: { class: "animation-test-fallback", "data-testid": "fallback" },
				fallbackText: "AC",
				showSrc: "avatar.png",
			});

			await expect.element(screen.getByTestId("fallback")).toBeInTheDocument();
			expect(screen.getByTestId("image").query()).toBe(null);
			expect(screen.getByTestId("fallback").query()).not.toBe(null);

			await userEvent.click(screen.getByText("Show image"));

			// The fallback unmounts once the image reports `loaded` to the root, after the image
			// mounts.
			await vi.waitFor(() => {
				expect(screen.getByTestId("fallback").query()).toBe(null);
			});
			expect(screen.getByTestId("image").query()).not.toBe(null);
		});
	});
});
