// PreviewCard.Viewport: the error outside a Positioner. Its containers and morphing run in the
// viewport suite (preview-card.conformance.test.ts).
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import PreviewCardMisplaced from "./fixtures/preview-card-misplaced.svelte";

describe("PreviewCard.Viewport", () => {
	it("throws a descriptive error when rendered outside PreviewCard.Positioner", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(
				render(PreviewCardMisplaced, { variant: "viewport-without-positioner" }),
			).rejects.toThrow(
				"Sohedra: <PreviewCard.Viewport> must be placed within <PreviewCard.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
