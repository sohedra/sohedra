// Toast.Root after a far drag: the swipe state resets when the release lands on the document or
// the pointer is cancelled, so the next swipe still dismisses the toast.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { firePointer, simulateSwipe } from "../../kit/kit-swipe.js";
import ToastDrag from "./fixtures/toast-drag.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

describe("<Toast.Root />", () => {
	describe("drag behavior regression", () => {
		it("resets drag state after releasing a far swipe even when the release lands on the document", async () => {
			await render(ToastWithProvider, { app: ToastDrag });

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();

			// Default swipeDirection=['down','right']. Dragging left triggers the damped, opposite-
			// direction path. Release on the document to cover browsers that don't deliver the final
			// pointer event back to the toast root.
			simulateSwipe(toastElement, 300, 100, -5000, 100, document);

			expect(toastElement).not.toHaveAttribute("data-swiping");
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-y")).toBe("0px");
			expect(toastElement.style.transition).toBe("");
			expect(toastElement.style.transform).toBe("");

			simulateSwipe(toastElement, 100, 100, 150, 100);

			await vi.waitFor(() => {
				expect(page.getByTestId("toast-root").query()).toBe(null);
			});
		});

		it("resets drag state after a document pointercancel", async () => {
			await render(ToastWithProvider, { app: ToastDrag });

			dispatch(page.getByRole("button", { name: "add toast" }), "click");

			const toastElement = page.getByTestId("toast-root").element();
			const init = { pointerId: 1, clientY: 100 };

			firePointer(toastElement, "pointerdown", { ...init, button: 0, clientX: 100 });
			firePointer(toastElement, "pointermove", { ...init, clientX: 101 });
			firePointer(toastElement, "pointermove", { ...init, clientX: 200 });

			expect(toastElement).toHaveAttribute("data-swiping");
			expect(toastElement).toHaveAttribute("data-swipe-direction", "right");

			// A release here would dismiss; a cancel snaps back.
			firePointer(document.documentElement, "pointercancel", { ...init, clientX: 200 });

			expect(page.getByTestId("toast-root").query()).not.toBe(null);
			expect(toastElement).not.toHaveAttribute("data-swiping");
			expect(toastElement).not.toHaveAttribute("data-swipe-direction");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px");
			expect(toastElement.style.getPropertyValue("--toast-swipe-movement-y")).toBe("0px");
			expect(toastElement.style.transition).toBe("");
			expect(toastElement.style.transform).toBe("");
		});
	});
});
