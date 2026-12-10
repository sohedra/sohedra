// Tooltip.Arrow: hidden from assistive technology, on the side the popup resolved, and marked
// uncentered when it can't point at the anchor.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import TooltipDemo from "./fixtures/tooltip-demo.svelte";

/** An open tooltip below a trigger `triggerWidth` wide, with a 10px arrow. */
function renderArrow({
	arrowPadding,
	triggerWidth = 20,
}: { arrowPadding?: number; triggerWidth?: number } = {}) {
	return render(TooltipDemo, {
		open: true,
		trigger: "T",
		triggerProps: { style: `width: ${triggerWidth}px; height: 20px` },
		positionerProps: { side: "bottom", arrowPadding },
		popupProps: { style: "width: 200px; height: 40px" },
		arrowProps: { style: "width: 10px; height: 10px" },
		content: "",
	});
}

describe("Tooltip.Arrow", () => {
	it("is hidden from assistive technology and mirrors the resolved side", async () => {
		await renderArrow();
		const arrow = page.getByTestId("arrow");
		await expect.element(arrow).toHaveAttribute("aria-hidden", "true");
		await expect.element(arrow).toHaveAttribute("data-side", "bottom");
		await expect.element(arrow).toHaveAttribute("data-open");
	});

	it("is marked uncentered when it cannot point at the anchor", async () => {
		await renderArrow({ arrowPadding: 40 });
		await expect.element(page.getByTestId("arrow")).toHaveAttribute("data-uncentered");
	});

	it("is not marked uncentered when it can point at the anchor", async () => {
		await renderArrow({ arrowPadding: 0, triggerWidth: 200 });
		await expect.element(page.getByTestId("arrow")).not.toHaveAttribute("data-uncentered");
	});
});
