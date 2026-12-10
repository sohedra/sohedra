// Tooltip.Popup: its content, and the error outside a Positioner.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipMisplaced from "./fixtures/tooltip-misplaced.svelte";

describe("Tooltip.Popup", () => {
	it("renders its children", async () => {
		await render(TooltipDemo, { open: true });

		await expect.element(page.getByText("Content", { exact: true })).toBeInTheDocument();
		expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
	});

	it("throws a descriptive error when rendered outside Tooltip.Positioner", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(
				render(TooltipMisplaced, { variant: "popup-without-positioner" }),
			).rejects.toThrow("Sohedra: <Tooltip.Popup> must be placed within <Tooltip.Positioner>.");
		} finally {
			errorSpy.mockRestore();
		}
	});
});
