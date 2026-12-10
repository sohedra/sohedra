// PreviewCard on a page has no axe violations, closed and open by each opening, and exposes the
// accessibility tree each state shows.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import PreviewCardPage from "./fixtures/preview-card-page.svelte";

const body = () => page.elementLocator(document.body);

describe("PreviewCard accessibility", () => {
	it("has no violations closed", async () => {
		await render(PreviewCardPage);
		await expect.element(page.getByRole("link", { name: "Svelte" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open", async () => {
		await render(PreviewCardPage, { open: true });
		await expect.element(page.getByTestId("preview")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations opened by hover", async () => {
		await render(PreviewCardPage);
		await userEvent.hover(page.getByRole("link", { name: "Svelte" }));
		await expect.element(page.getByTestId("preview")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations opened by keyboard focus", async () => {
		await render(PreviewCardPage);
		// A key press first, so the focus counts as keyboard focus (WebKit's Tab skips links).
		await userEvent.keyboard("{Shift}");
		(page.getByRole("link", { name: "Svelte" }).element() as HTMLElement).focus();
		await expect.element(page.getByTestId("preview")).toBeVisible();
		await expectNoAxeViolations();
	});

	describe("accessibility tree", () => {
		it("shows the link alone while closed", async () => {
			await render(PreviewCardPage);
			await expect.element(page.getByRole("link", { name: "Svelte" })).toBeVisible();
			await expect.element(body()).toMatchAriaInlineSnapshot(`
				- main:
				  - heading "About" [level=1]
				  - paragraph:
				    - text: Built with
				    - link "Svelte":
				      - /url: "#svelte"
				    - text: .
			`);
		});

		it("shows the card's content beside the link while open", async () => {
			await render(PreviewCardPage, { open: true });
			await expect.element(page.getByTestId("preview")).toBeVisible();
			await expect.element(body()).toMatchAriaInlineSnapshot(`
				- main:
				  - heading "About" [level=1]
				  - paragraph:
				    - text: Built with
				    - link "Svelte":
				      - /url: "#svelte"
				    - text: .
				- paragraph: Svelte is a UI framework that compiles components.
			`);
		});
	});
});
