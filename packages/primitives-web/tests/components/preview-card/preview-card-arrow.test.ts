// PreviewCard.Arrow: hidden from assistive technology, on the side the card resolved. Its part
// contract runs in preview-card.conformance.test.ts.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";

describe("PreviewCard.Arrow", () => {
	it("is hidden from assistive technology and mirrors the resolved side", async () => {
		await render(PreviewCardDemo, {
			open: true,
			positionerProps: { side: "bottom" },
			arrowProps: { style: "width: 10px; height: 10px" },
		});
		const arrow = page.getByTestId("arrow");
		await expect.element(arrow).toHaveAttribute("aria-hidden", "true");
		await expect.element(arrow).toHaveAttribute("data-side", "bottom");
	});
});
