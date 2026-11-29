// Avatar's server HTML on the page and its hydration: a cached image the browser decoded before
// hydration, preloaded or kept mounted, shows at once without a fallback flash or an enter
// animation; the server HTML names the avatar by its fallback; hydration logs no mismatch.
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { preloadImage, TRANSPARENT_IMAGE_DATA_URI } from "../../kit/kit-image.js";
import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import AvatarCached from "./fixtures/avatar-cached.svelte";
import AvatarPage from "./fixtures/avatar-page.svelte";

const CACHED = new URL("./fixtures/avatar-cached.svelte", import.meta.url);
const PAGE = new URL("./fixtures/avatar-page.svelte", import.meta.url);

/** The cached avatar's server HTML on the page, and its hydration. */
async function serverAvatar(keepMounted: boolean) {
	const container = serverHtmlOnPage(
		await renderOnServer(CACHED, { keepMounted, src: TRANSPARENT_IMAGE_DATA_URI }),
	);
	return {
		within: page.elementLocator(container),
		hydrate: () =>
			hydrateOnPage(container, AvatarCached, { keepMounted, src: TRANSPARENT_IMAGE_DATA_URI }),
	};
}

describe("Avatar.Image", () => {
	describe("prop: keepMounted", () => {
		it("renders the image in the server HTML and resolves cached images on hydration", async () => {
			// Pre-load so the browser cache has the decoded image.
			await preloadImage(TRANSPARENT_IMAGE_DATA_URI);

			const { within, hydrate } = await serverAvatar(true);

			// Unlike the default mode, the image is part of the server HTML, so the browser loads it
			// before hydration. Until hydration resolves the status, the fallback owns the
			// accessible name and the image is aria-hidden.
			await expect
				.element(within.getByTestId("image"))
				.toHaveAttribute("src", TRANSPARENT_IMAGE_DATA_URI);
			await expect.element(within.getByTestId("image")).toHaveAttribute("aria-hidden", "true");
			expect(within.getByRole("img").query()).toBe(null);
			await expect.element(within.getByText("JD")).toBeVisible();
			await expect
				.poll(() => (within.getByTestId("image").element() as HTMLImageElement).complete)
				.toBe(true);

			hydrate();

			// Hydration reads `image.complete` and resolves the status before paint, so the
			// fallback is removed without a flash.
			expect(within.getByRole("img", { name: "Jane Doe" }).element()).toHaveAttribute(
				"src",
				TRANSPARENT_IMAGE_DATA_URI,
			);
			expect(within.getByTestId("image").element()).not.toHaveAttribute("aria-hidden");
			expect(within.getByText("JD").query()).toBe(null);
		});
	});

	describe("animations", () => {
		afterEach(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});

		it("does not replay the enter animation for a cached image on hydration", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			await preloadImage(TRANSPARENT_IMAGE_DATA_URI);

			const { within, hydrate } = await serverAvatar(true);

			await expect
				.poll(() => (within.getByTestId("image").element() as HTMLImageElement).complete)
				.toBe(true);

			hydrate();

			// The browser painted the image before hydration, so animating it in would flash.
			expect(within.getByTestId("image").element()).not.toHaveAttribute("data-starting-style");
		});
	});

	describe("cached images", () => {
		it("does not flash fallback for a cached image during SSR hydration", async () => {
			// Pre-load so the browser cache has the decoded image.
			await preloadImage(TRANSPARENT_IMAGE_DATA_URI);

			// Server render: no effects run, so the fallback is in the HTML.
			const { within, hydrate } = await serverAvatar(false);

			await expect.element(within.getByText("JD")).toBeVisible();
			expect(within.getByRole("img").query()).toBe(null);

			// On hydration the preload finds the cached image complete, so the status resolves to
			// 'loaded' at once: no fallback flash. Read without waiting.
			hydrate();

			expect(within.getByRole("img").element()).toHaveAttribute("src", TRANSPARENT_IMAGE_DATA_URI);
			expect(within.getByText("JD").query()).toBe(null);
		});
	});
});

describe("Avatar hydration", () => {
	it("names the avatar by its fallback before and after hydration while no image loaded", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`- text: AL`);

		hydrateOnPage(container, AvatarPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`- text: AL`);
	});
});
