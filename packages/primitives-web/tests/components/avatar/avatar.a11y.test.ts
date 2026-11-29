// Avatar for assistive technology: a kept-mounted image hidden until it loads, while the fallback
// names the avatar; the accessibility tree and the axe checks with the fallback and the image. Its
// `load` and `error` are synthetic, as no real input sends them.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import { dispatch } from "../../kit/kit-events.js";
import { mockImageLoading, TRANSPARENT_IMAGE_DATA_URI } from "../../kit/kit-image.js";
import AvatarDemo from "./fixtures/avatar-demo.svelte";
import AvatarPage from "./fixtures/avatar-page.svelte";

describe("Avatar.Image", () => {
	beforeEach(() => {
		mockImageLoading({ completeOnSet: true });
	});

	describe("prop: keepMounted", () => {
		it("hides the image from assistive technology until it loads", async () => {
			const screen = await render(AvatarDemo, {
				imageProps: {
					alt: "Jane Doe",
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
				},
				pending: true,
			});

			// Only the fallback names the avatar while both are in the DOM.
			await expect.element(screen.getByTestId("image")).toHaveAttribute("aria-hidden", "true");
			expect(screen.getByRole("img").query()).toBe(null);

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).not.toHaveAttribute("aria-hidden");
			});
			expect(screen.getByRole("img", { name: "Jane Doe" }).query()).not.toBe(null);
		});

		it("keeps the image hidden from assistive technology after an error", async () => {
			const screen = await render(AvatarDemo, {
				imageProps: {
					alt: "Jane Doe",
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
				},
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "error");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).toHaveAttribute("data-error");
			});
			expect(screen.getByTestId("image").element()).toHaveAttribute("aria-hidden", "true");
			expect(screen.getByText("JD").query()).not.toBe(null);
		});

		it("hides the image from assistive technology again when the source changes", async () => {
			const imageProps = { alt: "Jane Doe", "data-testid": "image", keepMounted: true };
			const screen = await render(AvatarDemo, {
				imageProps: { ...imageProps, src: "avatar-1.png" },
				pending: true,
			});

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).not.toHaveAttribute("aria-hidden");
			});

			await screen.rerender({ imageProps: { ...imageProps, src: "avatar-2.png" } });

			await vi.waitFor(() => {
				expect(screen.getByTestId("image").element()).toHaveAttribute("aria-hidden", "true");
			});
		});

		it("preserves an explicitly provided aria-hidden value", async () => {
			const screen = await render(AvatarDemo, {
				imageProps: {
					alt: "Jane Doe",
					"aria-hidden": false,
					"data-testid": "image",
					keepMounted: true,
					src: "avatar.png",
				},
				pending: true,
			});

			await expect.element(screen.getByTestId("image")).toHaveAttribute("aria-hidden", "false");

			dispatch(screen.getByTestId("image"), "load");

			await vi.waitFor(() => {
				expect(screen.getByText("JD").query()).toBe(null);
			});
			await expect.element(screen.getByTestId("image")).toHaveAttribute("aria-hidden", "false");
		});
	});
});

describe("Avatar accessibility tree", () => {
	it("shows the fallback while the image hasn't loaded", async () => {
		const screen = await render(AvatarPage);
		await expect.element(screen.getByText("AL")).toBeVisible();
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`- text: AL`);
	});

	it("shows the image, named by its alt text, once it loads", async () => {
		const screen = await render(AvatarPage, { src: TRANSPARENT_IMAGE_DATA_URI });
		await expect.element(screen.getByRole("img", { name: "Ada Lovelace" })).toBeInTheDocument();
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`- img "Ada Lovelace"`);
	});
});

describe("Avatar axe", () => {
	it("has no violations while the fallback shows", async () => {
		const screen = await render(AvatarPage);
		await expect.element(screen.getByText("AL")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations once the image loads", async () => {
		const screen = await render(AvatarPage, { src: TRANSPARENT_IMAGE_DATA_URI });
		await expect.element(screen.getByRole("img", { name: "Ada Lovelace" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
