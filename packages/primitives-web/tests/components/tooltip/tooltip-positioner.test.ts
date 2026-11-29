// Tooltip.Positioner: the errors outside a Root and outside a Portal. Its placement runs in the
// positioner suite (tooltip.conformance.test.ts) and in tooltip.position.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { Tooltip } from "#lib/components/tooltip/index.js";

import TooltipMisplaced from "./fixtures/tooltip-misplaced.svelte";

describe("Tooltip.Positioner", () => {
	it("throws a descriptive error when rendered outside Tooltip.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Tooltip.Positioner as never)).rejects.toThrow(
				"Sohedra: <Tooltip.Positioner> must be placed within <Tooltip.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("throws a descriptive error when rendered outside Tooltip.Portal", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(
				render(TooltipMisplaced, { variant: "positioner-without-portal" }),
			).rejects.toThrow("Sohedra: <Tooltip.Positioner> must be placed within <Tooltip.Portal>.");
		} finally {
			errorSpy.mockRestore();
		}
	});
});
