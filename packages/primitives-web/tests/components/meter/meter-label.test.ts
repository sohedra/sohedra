// Meter.Label: the meter's `aria-labelledby` follows its id and goes with it, and the error
// outside a Meter.Root.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import MeterLabel from "#lib/components/meter/meter-label.svelte";
import MeterRoot from "#lib/components/meter/meter-root.svelte";

import MeterLabelToggle from "./fixtures/meter-label-toggle.svelte";

describe("Meter.Label", () => {
	it("updates and clears the meter label association", async () => {
		const screen = await render(MeterLabelToggle);

		const meter = screen.getByRole("meter");
		await expect.element(meter).toHaveAttribute("aria-labelledby", "label-a");

		await userEvent.click(screen.getByRole("button", { name: "Change id" }));
		await expect.element(meter).toHaveAttribute("aria-labelledby", "label-b");

		await userEvent.click(screen.getByRole("button", { name: "Remove label" }));
		await expect.element(meter).not.toHaveAttribute("aria-labelledby");
	});

	it("names no label once mounted without a Meter.Label", async () => {
		const screen = await render(MeterRoot, { value: 30 });

		await expect.element(screen.getByRole("meter")).not.toHaveAttribute("aria-labelledby");
	});

	it("throws a descriptive error when rendered outside Meter.Root", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MeterLabel)).rejects.toThrow(
				"Sohedra: <Meter.Label> must be placed within <Meter.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
