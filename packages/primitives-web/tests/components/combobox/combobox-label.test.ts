// Combobox.Label: warns without relying on React.captureOwnerStack when labeling an external input;
// does not run the development warning in production; labels the trigger with the id of the render
// element; does not reference a missing id when the render element removes it

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ComboboxLabelRender from "./fixtures/combobox-label-render.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

describe("Combobox.Label", () => {
	it("warns without relying on React.captureOwnerStack when labeling an external input", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await render(ComboboxTree, { withLabel: true, withPortal: false });

			expect(errorSpy).toHaveBeenCalledWith(
				expect.stringContaining("<Combobox.Label> labels <Combobox.Trigger> only."),
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	// `error()` is silent only in a production build (esm-env's `DEV`, core/foundation/log.ts:10),
	// which a development test run can't switch to.
	// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
	it.skip("does not run the development warning in production", () => {});

	describe("prop: render", () => {
		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("labels the trigger with the id of the render element", async () => {
			await render(ComboboxLabelRender, { part: "label", id: "custom" });

			await expect.element(page.getByText("Fruit")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("combobox")).toHaveAttribute("aria-labelledby", "custom");
		});

		// oxlint-disable-next-line vitest/no-disabled-tests -- held for S9 (owner question 42)
		it.skip("does not reference a missing id when the render element removes it", async () => {
			await render(ComboboxLabelRender, { part: "label", removeId: true });

			await expect.element(page.getByText("Fruit")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("combobox")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
