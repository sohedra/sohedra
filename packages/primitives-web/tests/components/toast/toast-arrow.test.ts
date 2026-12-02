// Toast.Arrow: the side of its positioner it mirrors, and the error outside a Toast.Positioner.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ToastAnchoredApp from "./fixtures/toast-anchored-app.svelte";
import ToastOutside from "./fixtures/toast-outside.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

describe("Toast.Arrow", () => {
	it("mirrors the resolved side of its positioner", async () => {
		await render(ToastWithProvider, {
			app: ToastAnchoredApp,
			appProps: { arrow: true, positionerProps: { side: "bottom" } },
		});

		await userEvent.click(page.getByRole("button", { name: "anchor" }));

		const arrow = page.getByTestId("arrow");
		await expect.element(arrow).toHaveAttribute("data-side", "bottom");
		await expect.element(arrow).toHaveAttribute("aria-hidden", "true");
	});

	it("throws a descriptive error when rendered outside <Toast.Positioner>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ToastOutside, { part: "arrow" })).rejects.toThrow(
				"Sohedra: <Toast.Arrow> must be placed within <Toast.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
