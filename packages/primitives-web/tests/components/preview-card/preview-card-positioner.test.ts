// PreviewCard.Positioner: a closing card stays out of the focus order and the accessibility tree.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import PreviewCardClosing from "./fixtures/preview-card-closing.svelte";

describe("PreviewCard.Positioner", () => {
	describe("while the card animates out", () => {
		it("is inert, so its content leaves the focus order and the accessibility tree", async () => {
			await render(PreviewCardClosing);
			const positioner = page.getByTestId("positioner");
			await expect.element(positioner).not.toHaveAttribute("inert");
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			await userEvent.keyboard("{Escape}");

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
			await expect.element(positioner).toHaveAttribute("inert");
		});
	});
});
