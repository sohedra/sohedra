// PreviewCard.Popup: its content, and the errors outside a Root and outside a Positioner.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { PreviewCard } from "#lib/components/preview-card/index.js";

import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";
import PreviewCardMisplaced from "./fixtures/preview-card-misplaced.svelte";

describe("PreviewCard.Popup", () => {
	it("throws a descriptive error when rendered outside PreviewCard.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(PreviewCard.Popup as never)).rejects.toThrow(
				"Sohedra: <PreviewCard.Popup> must be placed within <PreviewCard.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("throws a descriptive error when rendered outside PreviewCard.Positioner", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(
				render(PreviewCardMisplaced, { variant: "popup-without-positioner" }),
			).rejects.toThrow(
				"Sohedra: <PreviewCard.Popup> must be placed within <PreviewCard.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("renders its children", async () => {
		await render(PreviewCardDemo, { open: true });

		await expect.element(page.getByText("Content", { exact: true })).toBeInTheDocument();
		expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
	});
});
