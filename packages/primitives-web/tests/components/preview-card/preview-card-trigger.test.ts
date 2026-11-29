// PreviewCard.Trigger: the error outside a Root without a handle.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { PreviewCard } from "#lib/components/preview-card/index.js";

describe("PreviewCard.Trigger", () => {
	it("throws without PreviewCard.Root or a handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(PreviewCard.Trigger as never)).rejects.toThrow(
				"Sohedra: <PreviewCard.Trigger> must be placed within <PreviewCard.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
