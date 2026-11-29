// Progress.Label: the progress bar's `aria-labelledby` follows its id and goes with it, and the error
// outside a Progress.Root.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import ProgressLabel from "#lib/components/progress/progress-label.svelte";
import ProgressRoot from "#lib/components/progress/progress-root.svelte";

import ProgressLabelToggle from "./fixtures/progress-label-toggle.svelte";

describe("Progress.Label", () => {
	it("updates and clears the progress bar label association", async () => {
		const screen = await render(ProgressLabelToggle);

		const progressbar = screen.getByRole("progressbar");
		await expect.element(progressbar).toHaveAttribute("aria-labelledby", "label-a");

		await userEvent.click(screen.getByRole("button", { name: "Change id" }));
		await expect.element(progressbar).toHaveAttribute("aria-labelledby", "label-b");

		await userEvent.click(screen.getByRole("button", { name: "Remove label" }));
		await expect.element(progressbar).not.toHaveAttribute("aria-labelledby");
	});

	it("names no label once mounted without a Progress.Label", async () => {
		const screen = await render(ProgressRoot, { value: 30 });

		await expect.element(screen.getByRole("progressbar")).not.toHaveAttribute("aria-labelledby");
	});

	it("throws a descriptive error when rendered outside Progress.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ProgressLabel)).rejects.toThrow(
				"Sohedra: <Progress.Label> must be placed within <Progress.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
