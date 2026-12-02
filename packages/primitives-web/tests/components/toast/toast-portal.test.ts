// Toast.Portal's tab order: unlike a popup's portal, it leaves the toasts' controls tabbable when
// focus leaves it, so Tab, Shift+Tab or F6 can reach them again.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { focusVisibly } from "../../kit/kit-keyboard.js";
import ToastInPortal from "./fixtures/toast-in-portal.svelte";

describe("Toast.Portal", () => {
	it("keeps the toasts' controls tabbable after focus leaves the portal", async () => {
		await render(ToastInPortal);
		await expect.element(page.getByTestId("close")).toBeInTheDocument();
		const close = page.getByTestId("close");
		const root = page.getByTestId("root");

		focusVisibly(close.element());
		await expect.element(close).toHaveFocus();
		focusVisibly(page.getByTestId("outside").element());

		await expect.element(close).toHaveAttribute("tabindex", "0");
		await expect.element(close).not.toHaveAttribute("data-tabindex");
		await expect.element(root).toHaveAttribute("tabindex", "0");
	});
});
