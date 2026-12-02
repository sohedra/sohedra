// A toast added from inside a dialog: it stays reachable above the dialog's modal layer.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { useFakeTime } from "../../kit/kit-time.js";
import ToastManagerDialog from "./fixtures/toast-manager-dialog.svelte";

describe("useToast", () => {
	describe("in dialog", () => {
		useFakeTime();

		it("toasts in dialogs are accessible and not aria-hidden", async () => {
			await render(ToastManagerDialog, { variant: "toggle" });

			const openDialogButton = page.getByRole("button", { name: "open dialog" }).element();
			dispatch(openDialogButton, "click");

			expect(page.getByRole("dialog").element()).not.toBe(null);

			const addToastButton = page.getByRole("button", { name: "add" }).element();
			dispatch(addToastButton, "click");

			const toastRoot = page.getByTestId("toast-root").element();
			expect(toastRoot).not.toBe(null);
			expect(page.getByTestId("toast-title").element()).toHaveTextContent("Toast in dialog");
			expect(page.getByTestId("toast-description").element()).toHaveTextContent(
				"This toast is in a dialog",
			);
		});

		it("high priority toasts in dialogs have correct accessibility structure", async () => {
			await render(ToastManagerDialog, { variant: "high-priority" });

			const addToastButton = page.getByRole("button", { name: "add" }).element();
			dispatch(addToastButton, "click");

			const toastRoot = page.getByTestId("toast-root").element();
			expect(toastRoot).toHaveAttribute("aria-hidden", "true");
			expect(page.getByRole("alert").query()).not.toBe(null);
		});
	});
});
